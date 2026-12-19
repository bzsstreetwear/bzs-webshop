import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const newsletterSchema = z.object({
  email: z.string().trim().email(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = newsletterSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Érvényes e-mail-címet adj meg." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();

    const subscriber = await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: {},
      create: { email },
    });

    if (resend && process.env.MAIL_FROM) {
      await resend.emails.send({
        from: process.env.MAIL_FROM,
        to: email,
        subject: "Feliratkozás megerősítve – BZS",
        text: "Köszönjük, hogy feliratkoztál a hírlevelünkre.",
      });
    }

    return NextResponse.json(
      { ok: true, id: subscriber.id, email: subscriber.email },
      { status: 201 }
    );
  } catch (error) {
    console.error("Newsletter error:", error);
    return NextResponse.json(
      { error: "Nem sikerült a feliratkozás." },
      { status: 500 }
    );
  }
}
