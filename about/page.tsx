"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

interface CartEntry {
  qty?: number;
}

const CONTACT_EMAIL = "info@bzs-streetwear.hu";

const SOCIAL_LINKS = [
  { name: "TikTok", handle: "@szpfiu1", href: "https://www.tiktok.com/@szpfiu1" },
  { name: "Facebook", handle: "Buchalter Zsolt", href: "https://www.facebook.com/" },
  {
    name: "Instagram",
    handle: "@bzs.streetwear",
    href: "https://www.instagram.com/bzs.streetwear",
  },
];

function readCartCount(): number {
  try {
    const savedCart = window.localStorage.getItem("bzs_cart");
    if (!savedCart) return 0;
    const parsed = JSON.parse(savedCart) as CartEntry[];
    if (!Array.isArray(parsed)) return 0;
    return parsed.reduce((sum, item) => sum + (item.qty ?? 1), 0);
  } catch {
    return 0;
  }
}

export default function AboutPage() {
  const [lightMode, setLightMode] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Order & Shipping");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem("bzs_products_theme");
      if (savedTheme === "light") setLightMode(true);
    } catch {
      // ignore storage errors
    }
    setCartCount(readCartCount());

    function handleStorage(e: StorageEvent) {
      if (e.key === "bzs_cart") {
        setCartCount(readCartCount());
      }
      if (e.key === "bzs_products_theme") {
        setLightMode(e.newValue === "light");
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  function toggleLightMode() {
    setLightMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("bzs_products_theme", next ? "light" : "dark");
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setCopiedEmail(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    setSending(true);
    setErrorMsg(null);
    setSubmitted(false);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, topic, message }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Could not send message.");
        return;
      }

      setSubmitted(true);
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setErrorMsg("Network error while sending message.");
    } finally {
      setSending(false);
    }
  }

  const pageBg = lightMode ? "bg-white text-neutral-950" : "bg-[#070707] text-white";
  const borderCls = lightMode ? "border-neutral-200" : "border-white/10";
  const surfaceCls = lightMode ? "bg-neutral-100" : "bg-[#121212]";
  const cardBgCls = lightMode ? "bg-neutral-50" : "bg-[#0d0d0d]";
  const mutedCls = lightMode ? "text-neutral-600" : "text-white/60";
  const primaryBtn = lightMode
    ? "bg-neutral-950 text-white hover:bg-neutral-800"
    : "bg-white text-black hover:bg-neutral-200";
  const outlineBtn = lightMode
    ? "border-neutral-300 text-neutral-900 hover:border-neutral-950"
    : "border-white/20 text-white hover:border-white/50";

  return (
    <div className={`min-h-screen transition-colors duration-300 ${pageBg}`}>
      <Header cartCount={cartCount} />

      <main className="mx-auto max-w-[1440px] space-y-16 px-5 py-12 md:px-10 md:py-16">
        {/* Top bar + Hero */}
        <section className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em] ${borderCls} ${surfaceCls}`}
            >
              BZS Archive · Est. Drop 01
            </span>

            <button
              type="button"
              onClick={toggleLightMode}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-black italic tracking-tighter transition ${borderCls} ${surfaceCls}`}
            >
              <span>BZS</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold not-italic tracking-normal ${
                  lightMode ? "bg-neutral-950 text-white" : "bg-white text-black"
                }`}
              >
                {lightMode ? "Light Mode" : "Dark Mode"}
              </span>
            </button>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="space-y-4 lg:col-span-8">
              <h1 className="text-4xl font-black uppercase tracking-tight sm:text-5xl md:text-6xl">
                Industrial silhouettes built for daily rotation.
              </h1>
              <p className={`max-w-2xl text-base leading-relaxed md:text-lg ${mutedCls}`}>
                BZS Streetwear focuses on monochrome foundations, heavy cotton
                fabrics, and deliberate proportions. Every release is produced in
                small batches across rotating colorways with front and back
                graphics designed to layer.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <Link
                href="/products"
                className={`rounded-full px-6 py-3 text-xs font-bold uppercase tracking-wider transition ${primaryBtn}`}
              >
                Explore Collection
              </Link>
              <a
                href="#contact"
                className={`rounded-full border px-6 py-3 text-xs font-bold uppercase tracking-wider transition ${outlineBtn}`}
              >
                Get in Touch
              </a>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className={`rounded-2xl border p-6 ${borderCls} ${cardBgCls}`}>
              <p className="text-2xl font-black">240+ GSM</p>
              <p className={`mt-1 text-sm ${mutedCls}`}>
                Structured jersey weight across archive tees and layering pieces.
              </p>
            </div>
            <div className={`rounded-2xl border p-6 ${borderCls} ${cardBgCls}`}>
              <p className="text-2xl font-black">Multi-Color Drops</p>
              <p className={`mt-1 text-sm ${mutedCls}`}>
                Expanded palettes and washed tones mapped with front and back views.
              </p>
            </div>
            <div className={`rounded-2xl border p-6 ${borderCls} ${cardBgCls}`}>
              <p className="text-2xl font-black">14 Days</p>
              <p className={`mt-1 text-sm ${mutedCls}`}>
                Straightforward exchanges and returns from Hungary.
              </p>
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="scroll-mt-24 grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div>
              <p className={`text-xs font-bold uppercase tracking-[0.2em] ${mutedCls}`}>
                Direct Line
              </p>
              <h2 className="mt-1 text-2xl font-black uppercase tracking-tight md:text-3xl">
                Contact
              </h2>
              <p className={`mt-2 text-sm leading-relaxed ${mutedCls}`}>
                Questions about sizing, drop schedules, or wholesale inquiries?
                Send a message or reach out directly.
              </p>
            </div>

            <div className={`space-y-3 rounded-2xl border p-5 ${borderCls} ${cardBgCls}`}>
              <div className="flex items-center justify-between gap-2">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="truncate text-sm font-semibold underline-offset-4 hover:underline"
                >
                  {CONTACT_EMAIL}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className={`shrink-0 rounded-lg border px-3 py-1 text-xs font-semibold transition ${outlineBtn}`}
                >
                  {copiedEmail ? "Copied" : "Copy"}
                </button>
              </div>
              <p className={`text-xs ${mutedCls}`}>
                Support hours: Mon–Fri 09:00–17:00 CET · Hungary
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex items-center justify-between rounded-2xl border px-5 py-3.5 text-sm transition ${borderCls} ${cardBgCls} hover:border-current/40`}
                >
                  <span className="font-bold">{item.name}</span>
                  <span className={`text-xs ${mutedCls}`}>{item.handle} ↗</span>
                </a>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className={`space-y-4 rounded-3xl border p-6 md:p-8 lg:col-span-7 ${borderCls} ${cardBgCls}`}
          >
            <h3 className="text-lg font-bold uppercase tracking-wider">
              Send a Message
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (submitted) setSubmitted(false);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Your name"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none ${borderCls} ${surfaceCls}`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (submitted) setSubmitted(false);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="you@example.com"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none ${borderCls} ${surfaceCls}`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider">
                Topic
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className={`w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none ${borderCls} ${surfaceCls}`}
              >
                <option value="Order & Shipping">Order &amp; Shipping</option>
                <option value="Sizing & Fit">Sizing &amp; Fit</option>
                <option value="Returns & Exchanges">Returns &amp; Exchanges</option>
                <option value="Collaborations">Collaborations</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider">
                Message
              </label>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (submitted) setSubmitted(false);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Write your message..."
                className={`w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none ${borderCls} ${surfaceCls}`}
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className={`rounded-full px-7 py-3 text-xs font-bold uppercase tracking-wider transition disabled:opacity-60 ${primaryBtn}`}
            >
              {sending ? "Sending..." : "Send Message"}
            </button>

            {submitted && (
              <p className="text-xs font-medium text-emerald-500">
                Message sent. We will reply via email shortly.
              </p>
            )}

            {errorMsg && (
              <p className="text-xs font-medium text-rose-500">{errorMsg}</p>
            )}
          </form>
        </section>
      </main>

      <Footer />
    </div>
  );
}
