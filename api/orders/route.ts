import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const SESSION_COOKIE_NAME = "bzs_session";

// Made-to-order mód: ne dobjon 404-et hiányzó slugra, és ne blokkolja a készlet.
// Később szigorú készlethez állítsd false-ra.
const MADE_TO_ORDER = true;
const DEFAULT_MADE_TO_ORDER_PRICE_CENTS = 1490000; // 14 900 Ft
const DEFAULT_MADE_TO_ORDER_STOCK = 999;

const orderItemSchema = z.object({
  productId: z.string().trim().min(1).optional(),
  slug: z.string().trim().min(1).optional(),
  quantity: z.number().int().min(1).max(50),
});

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email(),
  items: z.array(orderItemSchema).min(1).max(30),
});

function formatHufFromCents(cents: number): string {
  const amount = Math.round(cents / 100);
  return `${amount.toLocaleString("hu-HU")} Ft`;
}

function humanizeSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || "dev-only-change-me-in-env";
}

function verifySessionToken(token: string | undefined): { userId: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, signatureB64] = parts;
  if (!payloadB64 || !signatureB64) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payloadB64)
    .digest();

  const providedSig = Buffer.from(signatureB64, "base64url");
  if (
    providedSig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(providedSig, expectedSig)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { userId?: unknown; exp?: unknown };

    if (typeof parsed.userId !== "string" || !parsed.userId) return null;
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) return null;

    return { userId: parsed.userId };
  } catch {
    return null;
  }
}

async function getSessionUserId(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const session = verifySessionToken(rawToken);
    if (!session) return null;

    const existingUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true },
    });

    return existingUser?.id ?? null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { customerName, customerEmail, items } = parsed.data;
    const normalizedEmail = customerEmail.toLowerCase();
    const sessionUserId = await getSessionUserId();

    // Összevonjuk az azonos termékeket, ha többször szerepelnek a kosárban
    const mergedMap = new Map<
      string,
      { keyType: "id" | "slug"; value: string; quantity: number }
    >();

    for (const item of items) {
      const keyType = item.productId ? "id" : "slug";
      const value = (item.productId || item.slug || "").trim();
      if (!value) {
        return NextResponse.json(
          { error: "Each item must include productId or slug" },
          { status: 400 }
        );
      }
      const mapKey = `${keyType}:${value}`;
      const existing = mergedMap.get(mapKey);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        mergedMap.set(mapKey, { keyType, value, quantity: item.quantity });
      }
    }

    const groupedItems = Array.from(mergedMap.values());

    const order = await prisma.$transaction(async (tx) => {
      const resolvedItems: {
        productId: string;
        quantity: number;
        unitPriceCents: number;
      }[] = [];

      let totalCents = 0;

      for (const entry of groupedItems) {
        let product = await tx.product.findUnique({
          where:
            entry.keyType === "id"
              ? { id: entry.value }
              : { slug: entry.value },
        });

        if (!product && MADE_TO_ORDER && entry.keyType === "slug") {
          product = await tx.product.create({
            data: {
              slug: entry.value,
              name: humanizeSlug(entry.value),
              priceCents: DEFAULT_MADE_TO_ORDER_PRICE_CENTS,
              stock: DEFAULT_MADE_TO_ORDER_STOCK,
              active: true,
            },
          });
        }

        if (!product || (!MADE_TO_ORDER && !product.active)) {
          throw new Error(`PRODUCT_NOT_FOUND:${entry.value}`);
        }

        if (!MADE_TO_ORDER) {
          const updated = await tx.product.updateMany({
            where: {
              id: product.id,
              active: true,
              stock: { gte: entry.quantity },
            },
            data: {
              stock: { decrement: entry.quantity },
            },
          });

          if (updated.count === 0) {
            throw new Error(`INSUFFICIENT_STOCK:${product.slug}`);
          }
        } else if (!product.active) {
          await tx.product.update({
            where: { id: product.id },
            data: { active: true },
          });
        }

        totalCents += product.priceCents * entry.quantity;
        resolvedItems.push({
          productId: product.id,
          quantity: entry.quantity,
          unitPriceCents: product.priceCents,
        });
      }

      return tx.order.create({
        data: {
          userId: sessionUserId,
          customerName,
          customerEmail: normalizedEmail,
          status: "PENDING",
          totalCents,
          items: {
            create: resolvedItems,
          },
        },
        include: {
          items: {
            include: {
              product: {
                select: { slug: true, name: true },
              },
            },
          },
        },
      });
    });

    // E-mail értesítés Resenddel (nem akadályozza a rendelés sikerét)
    let adminEmailSent = false;
    let customerEmailSent = false;

    if (resend) {
      const fromAddress =
        process.env.MAIL_FROM || "BZS Streetwear <onboarding@resend.dev>";

      const itemsSummary = order.items
        .map(
          (item) =>
            `- ${item.product.name} (${item.quantity}x) — ${formatHufFromCents(
              item.unitPriceCents * item.quantity
            )}`
        )
        .join("\n");

      const totalFormatted = formatHufFromCents(order.totalCents);

      if (process.env.ADMIN_NOTIFY_EMAIL) {
        try {
          await resend.emails.send({
            from: fromAddress,
            to: process.env.ADMIN_NOTIFY_EMAIL,
            replyTo: normalizedEmail,
            subject: `[BZS Order] ${order.id} — ${customerName} (${totalFormatted})`,
            text: `Új rendelés érkezett!\n\nRendelés ID: ${order.id}\nVevő: ${customerName}\nE-mail: ${normalizedEmail}\nStátusz: ${order.status}\n\nTételek:\n${itemsSummary}\n\nVégösszeg: ${totalFormatted}`,
          });
          adminEmailSent = true;
        } catch (mailError) {
          console.error("Order admin email failed (saved to DB):", mailError);
        }
      }

      try {
        await resend.emails.send({
          from: fromAddress,
          to: normalizedEmail,
          subject: `BZS Streetwear — Rendelés visszaigazolás (${order.id})`,
          text: `Szia ${customerName}!\n\nKöszönjük a rendelésedet! Megkaptuk és hamarosan feldolgozzuk.\n\nRendelés azonosító: ${order.id}\nStátusz: ${order.status}\n\nRendelt tételek:\n${itemsSummary}\n\nVégösszeg: ${totalFormatted}\n\nÜdvözlettel,\nBZS Streetwear`,
        });
        customerEmailSent = true;
      } catch (mailError) {
        console.error(
          "Order customer email failed (saved to DB):",
          mailError
        );
      }
    }

    return NextResponse.json(
      {
        ok: true,
        order,
        emails: {
          adminEmailSent,
          customerEmailSent,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.startsWith("PRODUCT_NOT_FOUND:")) {
        return NextResponse.json(
          { error: "One or more products are unavailable" },
          { status: 404 }
        );
      }
      if (error.message.startsWith("INSUFFICIENT_STOCK:")) {
        const slug = error.message.split(":")[1];
        return NextResponse.json(
          { error: `Insufficient stock for ${slug}` },
          { status: 409 }
        );
      }
    }

    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
