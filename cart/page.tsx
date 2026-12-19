"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export interface CartItem {
  productId?: string;
  slug: string;
  name: string;
  priceCents: number;
  qty: number;
}

function readCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem("bzs_cart");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(items: CartItem[]) {
  window.localStorage.setItem("bzs_cart", JSON.stringify(items));
  window.dispatchEvent(new StorageEvent("storage", { key: "bzs_cart" }));
  window.dispatchEvent(new Event("bzs_cart_updated"));
}

function mapOrderErrorMessage(status: number, serverError?: string): string {
  if (status === 409) {
    if (serverError?.startsWith("Insufficient stock for ")) {
      const slug = serverError.replace("Insufficient stock for ", "");
      return `Nincs elég készlet ebből a termékből: ${slug}. Kérlek, csökkentsd a mennyiséget a kosárban.`;
    }
    return "Nincs elég készlet az egyik kiválasztott termékből.";
  }

  if (status === 404) {
    return "A kosárban lévő egyik termék jelenleg nem elérhető.";
  }

  if (status === 400) {
    return "Kérlek, ellenőrizd a megadott nevet, e-mail címet és a kosár tételeit.";
  }

  return serverError || "A rendelés leadása nem sikerült. Próbáld újra később.";
}

function formatHuf(cents: number): string {
  return `${Math.round(cents / 100).toLocaleString("hu-HU")} Ft`;
}

export default function CartPage() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<{
    id: string;
    totalCents: number;
  } | null>(null);

  useEffect(() => {
    setCartItems(readCart());
    setLoaded(true);

    function handleStorage(e: StorageEvent) {
      if (e.key === "bzs_cart") {
        setCartItems(readCart());
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      try {
        const res = await fetch("/api/auth/me", {
          cache: "no-store",
          credentials: "include",
        });
        if (!res.ok) return;

        const data = (await res.json().catch(() => null)) as {
          user?: { fullName?: string | null; email?: string | null };
          fullName?: string | null;
          email?: string | null;
        } | null;

        const user = data?.user ?? data;
        if (!user || cancelled) return;

        setCustomerName((prev) => prev || user.fullName || "");
        setCustomerEmail((prev) => prev || user.email || "");
      } catch {
        // Vendégként vagy hálózati hiba esetén csendben maradunk
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  const cartCount = cartItems.reduce((sum, item) => sum + (item.qty ?? 1), 0);
  const subtotalCents = cartItems.reduce(
    (sum, item) => sum + (item.priceCents ?? 0) * (item.qty ?? 1),
    0
  );

  function updateQty(slug: string, delta: number) {
    const next = cartItems
      .map((item) =>
        item.slug === slug ? { ...item, qty: (item.qty ?? 1) + delta } : item
      )
      .filter((item) => item.qty > 0);

    setCartItems(next);
    saveCart(next);
    if (errorMsg) setErrorMsg(null);
  }

  function removeItem(slug: string) {
    const next = cartItems.filter((item) => item.slug !== slug);
    setCartItems(next);
    saveCart(next);
    if (errorMsg) setErrorMsg(null);
  }

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    if (submitting || cartItems.length === 0) return;

    setSubmitting(true);
    setErrorMsg(null);
    setOrderSuccess(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          items: cartItems.map((item) => ({
            productId: item.productId,
            slug: item.slug,
            quantity: item.qty ?? 1,
          })),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        order?: { id: string; totalCents: number };
      };

      if (!res.ok) {
        setErrorMsg(mapOrderErrorMessage(res.status, data.error));
        return;
      }

      if (data.order) {
        setOrderSuccess({
          id: data.order.id,
          totalCents: data.order.totalCents,
        });
      }

      setCartItems([]);
      saveCart([]);
      setCustomerName("");
      setCustomerEmail("");
    } catch {
      setErrorMsg(
        "Hálózati hiba történt. Ellenőrizd a kapcsolatot, és próbáld újra."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden bg-[#070707] text-white">
      <Header cartCount={cartCount} />

      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-8 sm:px-6 md:px-10 md:py-12 2xl:max-w-[1360px] 2xl:px-14">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/45 2xl:text-sm">
              BZS Streetwear
            </p>
            <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl 2xl:text-4xl">
              Kosár &amp; Rendelés
            </h1>
          </div>
          <Link
            href="/products"
            className="shrink-0 text-xs font-semibold uppercase tracking-wider text-white/65 transition hover:text-white 2xl:text-sm"
          >
            ← Vissza a termékekhez
          </Link>
        </div>

        {orderSuccess && (
          <div className="mb-8 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-sm text-emerald-300 2xl:text-base">
            <p className="font-bold">Rendelés sikeresen leadva!</p>
            <p className="mt-1 break-all text-xs text-emerald-200/90 2xl:text-sm">
              Azonosító: <strong className="font-mono">{orderSuccess.id}</strong>{" "}
              · Végösszeg: <strong>{formatHuf(orderSuccess.totalCents)}</strong>
            </p>
          </div>
        )}

        {!loaded ? (
          <p className="text-sm text-white/50 2xl:text-base">
            Kosár betöltése...
          </p>
        ) : cartItems.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0d0d0d] p-8 text-center sm:p-10">
            <p className="text-lg font-bold 2xl:text-xl">
              A kosarad jelenleg üres.
            </p>
            <p className="mt-1 text-sm text-white/55 2xl:text-base">
              Nézd meg a legújabb BZS darabokat, és tegyél valamit a kosárba.
            </p>
            <Link
              href="/products"
              className="mt-6 inline-block rounded-full bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-neutral-200 2xl:text-sm"
            >
              Kollekció megtekintése
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
            {/* Kosár tételek */}
            <div className="min-w-0 space-y-3 lg:col-span-7">
              {cartItems.map((item) => (
                <div
                  key={item.slug}
                  className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0d0d0d] p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold 2xl:text-base">
                      {item.name}
                    </p>
                    <p className="text-xs text-white/50 2xl:text-sm">
                      {formatHuf(item.priceCents)} / db
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <div className="flex items-center rounded-xl border border-white/15 bg-[#121212]">
                      <button
                        type="button"
                        onClick={() => updateQty(item.slug, -1)}
                        className="min-h-[44px] min-w-[44px] px-3 py-1.5 text-sm font-bold text-white/80 transition hover:text-white"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-xs font-bold 2xl:text-sm">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.slug, 1)}
                        className="min-h-[44px] min-w-[44px] px-3 py-1.5 text-sm font-bold text-white/80 transition hover:text-white"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.slug)}
                      className="min-h-[44px] px-2 text-xs text-white/45 transition hover:text-rose-400 2xl:text-sm"
                    >
                      Törlés
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Checkout űrlap */}
            <form
              onSubmit={handleCheckout}
              className="min-w-0 space-y-4 rounded-3xl border border-white/10 bg-[#0d0d0d] p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-5"
            >
              <h2 className="text-base font-bold uppercase tracking-wider 2xl:text-lg">
                Rendelés összegzése
              </h2>

              <div className="flex items-center justify-between gap-4 border-y border-white/10 py-3 text-sm 2xl:text-base">
                <span className="text-white/60">Becsült végösszeg</span>
                <span className="font-black">{formatHuf(subtotalCents)}</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/75 2xl:text-sm">
                  Teljes név
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  disabled={submitting}
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Pl. Kovács Bence"
                  className="w-full rounded-xl border border-white/15 bg-[#121212] px-4 py-2.5 text-base text-white placeholder:text-white/35 focus:border-white/50 focus:outline-none disabled:opacity-60"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-white/75 2xl:text-sm">
                  E-mail cím
                </label>
                <input
                  type="email"
                  required
                  disabled={submitting}
                  value={customerEmail}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="te@pelda.hu"
                  className="w-full rounded-xl border border-white/15 bg-[#121212] px-4 py-2.5 text-base text-white placeholder:text-white/35 focus:border-white/50 focus:outline-none disabled:opacity-60"
                />
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300 2xl:text-sm">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] w-full rounded-full bg-white py-3 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 2xl:text-sm"
              >
                {submitting ? "Rendelés küldése..." : "Rendelés leadása"}
              </button>
            </form>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
