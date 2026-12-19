import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  postalCode: z.string().trim().max(20).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  addressLine: z.string().trim().max(160).optional().or(z.literal("")),
  gender: z.enum(["FEMALE", "MALE", "OTHER", "PREFER_NOT_TO_SAY"]),
});

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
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

  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Nincs bejelentkezve" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Hibás profiladatok" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      fullName: parsed.data.fullName,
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

  return NextResponse.json({ ok: true, user });
}
