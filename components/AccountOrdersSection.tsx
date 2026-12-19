"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface AccountOrderItem {
  id: string;
  quantity: number;
  unitPriceCents: number;
  product: {
    name: string;
    slug: string;
  };
}

interface AccountOrder {
  id: string;
  status: string;
  totalCents: number;
  createdAt: string;
  items: AccountOrderItem[];
}

function formatHuf(cents: number): string {
  return `${Math.round(cents / 100).toLocaleString("hu-HU")} Ft`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("hu-HU", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function AccountOrdersSection() {
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      try {
        const res = await fetch("/api/account/orders", {
          cache: "no-store",
          credentials: "include",
        });

        if (res.status === 401) {
          if (!cancelled) {
            setOrders([]);
            setLoading(false);
          }
          return;
        }

        const data = (await res.json().catch(() => ({}))) as {
          orders?: AccountOrder[];
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || "Failed to load orders");
        }

        if (!cancelled) {
          setOrders(Array.isArray(data.orders) ? data.orders : []);
        }
      } catch {
        if (!cancelled) {
          setError("Nem sikerült betölteni a rendeléseidet.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOrders();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="mt-10 rounded-3xl border border-white/10 bg-[#0d0d0d] p-6">
      <div className="mb-5 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/45">
            Előzmények
          </p>
          <h2 className="mt-1 text-lg font-bold uppercase tracking-wider">
            Rendeléseim
          </h2>
        </div>
        <Link
          href="/products"
          className="text-xs font-semibold uppercase tracking-wider text-white/65 transition hover:text-white"
        >
          Új vásárlás →
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-white/50">Rendelések betöltése...</p>
      ) : error ? (
        <p className="text-sm text-rose-300">{error}</p>
      ) : orders.length === 0 ? (
        <p className="text-sm text-white/55">
          Még nincs rögzített rendelésed ehhez a fiókhoz.
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-white/10 bg-[#121212] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-white">
                    {order.id}
                  </span>
                  <span className="text-white/45">
                    {formatDate(order.createdAt)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white/80">
                    {order.status}
                  </span>
                  <span className="font-bold text-white">
                    {formatHuf(order.totalCents)}
                  </span>
                </div>
              </div>

              <ul className="mt-3 space-y-1.5 text-xs text-white/75">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span>
                      {item.product.name}{" "}
                      <span className="text-white/45">× {item.quantity}</span>
                    </span>
                    <span className="text-white/60">
                      {formatHuf(item.unitPriceCents * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
