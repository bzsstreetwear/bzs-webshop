import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getSessionCookieOptions,
  hashPassword,
} from "@/lib/auth";

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  postalCode: z.string().trim().max(20).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  addressLine: z.string().trim().max(160).optional().or(z.literal("")),
  gender: z
    .enum(["FEMALE", "MALE", "OTHER", "PREFER_NOT_TO_SAY"])
    .default("PREFER_NOT_TO_SAY"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Hibás regisztrációs adatok", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Ezzel az e-mail címmel már létezik fiók." },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: {
        fullName: parsed.data.fullName,
        email,
        passwordHash: hashPassword(parsed.data.password),
        phone: parsed.data.phone || null,
        postalCode: parsed.data.postalCode || null,
        city: parsed.data.city || null,
        addressLine: parsed.data.addressLine || null,
        gender: parsed.data.gender,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        postalCode: true,
        city: true,
        addressLine: true,
        gender: true,
      },
    });

    const token = createSessionToken(user.id);
    const res = NextResponse.json({ ok: true, user }, { status: 201 });
    res.cookies.set(getSessionCookieOptions(token));
    return res;
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json({ error: "Regisztrációs hiba" }, { status: 500 });
  }
}
