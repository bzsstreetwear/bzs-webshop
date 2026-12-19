import { NextResponse } from "next/server";
import { getClearSessionCookieOptions } from "@/lib/auth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(getClearSessionCookieOptions());
  return res;
}
