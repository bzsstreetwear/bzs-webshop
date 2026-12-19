"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const SLIDES = [
  {
    src: "/hero-1.jpeg",
    alt: "BZS Archive – graffitis betonfal",
    line1: "BZS",
    line2: "Graphic Hoodie",
    tagline: "Style. Identity. Forever.",
    cta: "Felfedezem →",
    href: "/products?cat=tees",
    objectPos: "object-[68%_35%]",
  },
  {
    src: "/hero-2.jpeg",
    alt: "BZS Core – három hoodie modell",
    line1: "BZS",
    line2: "Hoodie",
    tagline: "Premium quality material.",
    cta: "Felfedezem →",
    href: "/products?cat=hoodies",
    objectPos: "object-center",
  },
  {
    src: "/hero-3.jpeg",
    alt: "BZS Zip Archive – cipzáras felső közelkép",
    line1: "BZS",
    line2: "Full-Zip Hoodie",
    tagline: "Built for quality. Never gets old.",
    cta: "Felfedezem →",
    href: "/products?cat=zip",
    objectPos: "object-[72%_45%]",
  },
];

const CATEGORIES = [
  {
    name: "T-shirt",
    tag: "ESSENTIAL",
    href: "/products?cat=tees",
    img: "/products/5.jpeg",
    pos: "object-center",
  },
  {
    name: "Hoodie",
    tag: "Boxy Fit",
    href: "/products?cat=hoodies",
    img: "/products/felhuzos-hoodie_fekete_elol.png",
    pos: "object-center",
  },
  {
    name: "Zip-up hoodie",
    tag: "LAYERING",
    href: "/products?cat=zip",
    img: "/products/cipzaros-hoodie_fekete_elol.png",
    pos: "object-center",
  },
  {
    name: "Sweatpants",
    tag: "RELAXED",
    href: "/products?cat=pants",
    img: "/products/melegito_fekete_elol.png",
    pos: "object-center",
  },
  {
    name: "Baseball cap",
    tag: "LOWKEY",
    href: "/products?cat=caps",
    img: "/products/sapka_fekete_elol.png",
    pos: "object-center",
  },
  {
    name: "Sunglasses",
    tag: "ACETATE",
    href: "/products?cat=eyewear",
    img: "/products/napszemuveg_fekete_elol.png",
    pos: "object-center",
  },
];

export default function HomePage() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, []);

  const current = SLIDES[active];

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <Header />

      <main className="mx-auto max-w-[1440px] px-3 pt-3 md:px-6 md:pt-5">
        {/* Hero slider */}
        <section className="relative h-[58vh] min-h-[430px] max-h-[650px] w-full overflow-hidden rounded-3xl border border-white/12 bg-[#0b0b0b]">
          {SLIDES.map((slide, idx) => (
            <img
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              className={`absolute inset-0 h-full w-full object-cover grayscale contrast-125 transition-all duration-700 ease-out ${
                slide.objectPos
              } ${idx === active ? "scale-100 opacity-100" : "scale-105 opacity-0"}`}
            />
          ))}

          <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/55 to-black/15" />

          <div className="relative z-10 flex h-full flex-col justify-center px-7 md:px-14 lg:px-16">
            <div className="max-w-xl">
              <div className="relative inline-block">
                <p className="text-5xl font-black italic leading-[0.9] tracking-tight text-white sm:text-6xl md:text-7xl">
                  {current.line1}
                </p>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[-4%] top-[56%] h-[3px] w-[108%] -rotate-3 bg-white"
                />
              </div>

              <h1 className="mt-1 text-5xl font-black italic leading-[0.94] tracking-tight text-white uppercase sm:text-6xl md:text-7xl">
                {current.line2}
              </h1>

              <p className="mt-4 text-sm font-semibold tracking-[0.28em] text-white/85 uppercase md:text-base">
                {current.tagline}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href={current.href}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black shadow transition hover:bg-neutral-200"
                >
                  {current.cta}
                </Link>
                <Link
                  href="/products"
                  className="inline-flex items-center rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white/90 backdrop-blur transition hover:border-white/45 hover:bg-white/10"
                >
                  Teljes kollekció
                </Link>
              </div>

              {/* Váltósávok */}
              <div className="mt-7 flex items-center gap-2">
                {SLIDES.map((slide, idx) => (
                  <button
                    key={slide.src}
                    type="button"
                    onClick={() => setActive(idx)}
                    aria-label={`${idx + 1}. kép`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === active ? "w-11 bg-white" : "w-4 bg-white/30 hover:bg-white/65"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6 kategóriás modernizált sáv */}
        <section className="mt-4 rounded-3xl border border-white/10 bg-[#0b0b0b] p-4 md:p-5">
          <div className="mb-3.5 flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-white/55">
              Kategóriák
            </h2>
            <Link
              href="/products"
              className="text-xs font-medium text-white/75 transition hover:text-white"
            >
              Összes megtekintése →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.name}
                href={cat.href}
                className="group relative overflow-hidden rounded-2xl border border-white/12 bg-[#121212] transition duration-300 hover:-translate-y-0.5 hover:border-white/40"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-b from-[#1d1d1d] to-[#080808]">
                  <img
                    src={cat.img}
                    alt={cat.name}
                    className={`h-full w-full object-cover grayscale contrast-125 transition duration-500 group-hover:scale-105 ${cat.pos}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />
                  <span className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-white/80 backdrop-blur">
                    {cat.tag}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">
                        {cat.name}
                      </span>
                      <span className="text-xs text-white/60 transition group-hover:translate-x-0.5 group-hover:text-white">
                        →
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
