import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  topic: z.string().trim().min(2).max(120),
  message: z.string().trim().min(5).max(4000),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid form data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { name, email, topic, message } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const saved = await prisma.contactMessage.create({
      data: {
        name,
        email: normalizedEmail,
        topic,
        message,
      },
    });

    let emailSent = false;

    if (resend && process.env.ADMIN_NOTIFY_EMAIL) {
      try {
        await resend.emails.send({
          from:
            process.env.MAIL_FROM || "BZS Streetwear <onboarding@resend.dev>",
          to: process.env.ADMIN_NOTIFY_EMAIL,
          replyTo: normalizedEmail,
          subject: `[BZS Contact] ${topic} — ${name}`,
          text: `ID: ${saved.id}\nName: ${name}\nEmail: ${normalizedEmail}\nTopic: ${topic}\n\n${message}`,
        });
        emailSent = true;
      } catch (mailError) {
        console.error("Contact email send failed (saved to DB):", mailError);
      }
    }

    return NextResponse.json(
      { ok: true, id: saved.id, emailSent },
      { status: 201 }
    );
  } catch (error) {
    console.error("Contact error:", error);
    return NextResponse.json(
      { error: "Failed to save contact message" },
      { status: 500 }
    );
  }
}
