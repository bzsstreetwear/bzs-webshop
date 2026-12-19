"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

const CONTACT_EMAIL = "info@bzs-streetwear.hu";

const SOCIAL_LINKS = [
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@szpfiu1",
    label: "@szpfiu1",
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/",
    label: "Buchalter Zsolt",
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/bzs.streetwear",
    label: "@bzs.streetwear",
  },
];

export function Footer() {
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setErrorMessage(
          typeof data?.error === "string"
            ? data.error
            : "Could not subscribe right now."
        );
        return;
      }

      setStatusMessage(
        "Subscribed — we will notify you before the next BZS drop."
      );
      setEmail("");
    } catch {
      setErrorMessage("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="mt-8 border-t border-white/10 bg-[#060606] text-white">
      <div className="mx-auto max-w-[1440px] px-5 py-12 md:px-10">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Link
              href="/"
              className="relative inline-block text-2xl font-black italic tracking-tighter text-white"
            >
              <span className="relative z-10">BZS</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[-6%] top-[54%] h-[2px] w-[112%] -rotate-6 bg-white"
              />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-white/65">
              Monochrome industrial streetwear pieces in limited drops. Designed
              for everyday wear.
            </p>

            <form onSubmit={handleSubscribe} className="flex max-w-md gap-2 pt-1">
              <input
                type="email"
                required
                disabled={submitting}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (statusMessage) setStatusMessage(null);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="Email for drop alerts..."
                className="w-full rounded-xl border border-white/15 bg-[#111111] px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={submitting}
                className="shrink-0 rounded-xl bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Sending..." : "Subscribe"}
              </button>
            </form>
            {errorMessage && (
              <p className="text-xs text-red-400">{errorMessage}</p>
            )}
            {statusMessage && (
              <p className="text-xs text-emerald-400">{statusMessage}</p>
            )}
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-white/45">
              Navigation
            </h2>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li><Link href="/" className="transition hover:text-white">Home</Link></li>
              <li><Link href="/products" className="transition hover:text-white">Collection</Link></li>
              <li><Link href="/about" className="transition hover:text-white">About</Link></li>
              <li><Link href="/about#contact" className="transition hover:text-white">Contact</Link></li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-white/45">
              Social
            </h2>
            <ul className="space-y-2.5 text-sm text-white/80">
              {SOCIAL_LINKS.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex flex-col transition hover:text-white"
                  >
                    <span className="font-medium">{item.name}</span>
                    <span className="text-xs text-white/45 group-hover:text-white/75">
                      {item.label}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-white/45">
              Contact
            </h2>
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0e0e0e] p-4">
              <div className="flex items-center justify-between gap-2">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="truncate text-sm font-medium text-white underline-offset-4 hover:underline"
                >
                  {CONTACT_EMAIL}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="shrink-0 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-white/90 transition hover:bg-white/15"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="text-xs text-white/50">
                Support: Mon–Fri 09:00–17:00 · Hungary
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row sm:items-center">
          <p>© {year} BZS Streetwear. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/about#contact" className="hover:text-white">Shipping &amp; Returns</Link>
            <Link href="/about#contact" className="hover:text-white">Privacy Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
