"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Főoldal" },
  { href: "/products", label: "Gyűjtemény" },
  { href: "/about", label: "Rólunk" },
  { href: "/about#contact", label: "Kapcsolat" },
];

function readCartCountFromStorage(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem("bzs_cart");
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return 0;
    return parsed.reduce(
      (sum, item) => sum + (Number(item?.qty ?? item?.quantity ?? 1) || 0),
      0
    );
  } catch {
    return 0;
  }
}

export function Header({ cartCount }: { cartCount?: number }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [storedCount, setStoredCount] = useState(0);

  useEffect(() => {
    const sync = () => setStoredCount(readCartCountFromStorage());
    sync();

    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === "bzs_cart") sync();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("bzs_cart_updated", sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("bzs_cart_updated", sync);
    };
  }, [pathname]);

  const effectiveCount = typeof cartCount === "number" ? cartCount : storedCount;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:px-10">
        {/* Left: BZS logo */}
        <Link
          href="/"
          className="relative inline-block text-2xl font-black italic tracking-tighter text-white md:text-3xl"
        >
          <span className="relative z-10">BZS</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[-6%] top-[54%] h-[2px] w-[112%] -rotate-6 bg-white"
          />
        </Link>

        {/* Center: Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-white/80 md:flex lg:gap-9"
        >
          {NAV_ITEMS.map((item) => {
            const baseHref = item.href.split("#")[0];
            const active = pathname === baseHref && !item.href.includes("#");
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`transition hover:text-white ${
                  active ? "text-white" : "text-white/75"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Search, Account, Cart icons */}
        <div className="flex items-center gap-4 text-white/85 md:gap-5">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search"
            aria-expanded={searchOpen}
            className="transition hover:text-white"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </button>

          <Link
            href="/account"
            aria-label="Account"
            className="transition hover:text-white"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
            </svg>
          </Link>

          <Link
            href="/cart"
            aria-label="Cart"
            className="relative transition hover:text-white"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
            >
              <circle cx="9" cy="20" r="1.5" />
              <circle cx="18" cy="20" r="1.5" />
              <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.8a1 1 0 0 0 1-.8L21 7H6" />
            </svg>
            <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-black">
              {effectiveCount}
            </span>
          </Link>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-white/10 bg-[#0d0d0d] px-5 py-3 md:px-10">
          <form action="/products" className="mx-auto flex max-w-xl gap-2">
            <input
              type="text"
              name="q"
              autoFocus
              placeholder="Search the BZS collection..."
              className="w-full border border-white/20 bg-black px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              className="bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-black hover:bg-white/85"
            >
              Search
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
