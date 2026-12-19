"use client";

import Link from "next/link";
import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

type ColorKey = "fekete" | "bordo" | "feher" | "navy" | "szurke" | "vilagoskek";
type CategoryKey =
  | "all"
  | "tees"
  | "hoodies"
  | "zip"
  | "pants"
  | "caps"
  | "eyewear"
  | "outerwear";

interface ProductItem {
  id: string;
  groupId?: string;
  name: string;
  subtitle: string;
  category: Exclude<CategoryKey, "all">;
  categoryLabel: string;
  priceFt: number;
  badge?: string;
  styleCode: string;
  colorDisplay: string;
  description: string;
  fitNote: string;
  rating: number;
  reviewsCount: number;
  sizes: string[];
  colors: ColorKey[];
  defaultColor: ColorKey;
  images: Partial<Record<ColorKey, { front: string; back?: string }>>;
  fallbackImg: string;
  pairWithIds: string[];
}

interface ApiProduct {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  stock: number;
  active: boolean;
}

interface CartEntry {
  key: string;
  productId?: string;
  slug: string;
  name: string;
  color: ColorKey;
  size: string;
  priceFt: number;
  priceCents: number;
  image: string;
  qty: number;
}

const COLOR_META: Record<ColorKey, { label: string; swatch: string }> = {
  fekete: { label: "Black", swatch: "#111111" },
  bordo: { label: "Burgundy", swatch: "#5b1522" },
  feher: { label: "White", swatch: "#f5f5f5" },
  navy: { label: "Navy", swatch: "#172544" },
  szurke: { label: "Grey", swatch: "#52525b" },
  vilagoskek: { label: "Light Blue", swatch: "#93b4d4" },
};

const CATEGORIES: { id: CategoryKey; label: string }[] = [
  { id: "all", label: "All Products" },
  { id: "tees", label: "Tees & Polos" },
  { id: "hoodies", label: "Hoodies" },
  { id: "zip", label: "Zip Hoodies" },
  { id: "outerwear", label: "Outerwear" },
  { id: "pants", label: "Pants & Denim" },
  { id: "caps", label: "Caps" },
  { id: "eyewear", label: "Eyewear" },
];

const TEE_IMAGES: Partial<Record<ColorKey, { front: string; back?: string }>> = {
  szurke: { front: "/products/1.jpeg", back: "/products/2.jpeg" },
  fekete: { front: "/products/3.jpeg", back: "/products/4.jpeg" },
  feher: { front: "/products/5.jpeg", back: "/products/6.jpeg" },
  navy: { front: "/products/7.jpeg", back: "/products/8.jpeg" },
  bordo: { front: "/products/9.jpeg", back: "/products/10.jpeg" },
};

const TEE_COLORS: ColorKey[] = ["feher", "fekete", "szurke", "navy", "bordo"];

function makeTeeVariant(
  color: ColorKey,
  styleCode: string,
  badge?: string
): ProductItem {
  const label = COLOR_META[color].label;
  return {
    id: `bzs-polo-${color}`,
    groupId: "bzs-polo",
    name: `BZS Archive Tee – ${label}`,
    subtitle: "240 GSM cotton tee (front/back graphic)",
    category: "tees",
    categoryLabel: "Tees & Polos",
    priceFt: 12990,
    badge,
    styleCode,
    colorDisplay: "White / Black / Grey / Navy / Burgundy",
    description:
      "Heavyweight cotton tee with a minimal chest BZS mark and a large signature graphic on the back.",
    fitNote: "Relaxed boxy fit; ideal for layering under zip hoodies.",
    rating: 4.8,
    reviewsCount: 94,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: TEE_COLORS,
    defaultColor: color,
    images: TEE_IMAGES,
    fallbackImg: "/products/3.jpeg",
    pairWithIds: [],
  };
}

const PRODUCTS: ProductItem[] = [
  makeTeeVariant("feher", "BZS-TS-01", "DROP 01"),
  makeTeeVariant("fekete", "BZS-TS-02", "DROP 01"),
  makeTeeVariant("szurke", "BZS-TS-03", "DROP 01"),
  makeTeeVariant("navy", "BZS-TS-04", "DROP 01"),
  makeTeeVariant("bordo", "BZS-TS-05", "DROP 01"),
];

const ALL_SIZES = ["S", "M", "L", "XL", "XXL", "ONE SIZE"];

function formatFt(amount: number) {
  return `${Math.round(amount).toLocaleString("en-US")} Ft`;
}

function getProductImage(
  product: ProductItem,
  color: ColorKey,
  view: "front" | "back" = "front"
) {
  const entry = product.images[color];
  if (view === "back" && entry?.back) return entry.back;
  if (entry?.front) return entry.front;
  const firstColor = product.defaultColor ?? product.colors[0];
  return product.images[firstColor]?.front ?? product.fallbackImg;
}

function mapColorToSlug(color: ColorKey): string {
  if (color === "fekete") return "bzs-archive-tee-black";
  if (color === "szurke") return "bzs-archive-tee-washed-grey";
  return `bzs-polo-${color}`;
}

function mapOrderErrorMessage(status: number, serverError?: string): string {
  if (status === 409) {
    if (serverError?.startsWith("Insufficient stock for ")) {
      const slug = serverError.replace("Insufficient stock for ", "");
      return `Nincs elég készlet ebből a termékből: ${slug}. Csökkentsd a mennyiséget.`;
    }
    return "Nincs elég készlet az egyik kiválasztott termékből.";
  }
  if (status === 404) {
    return "A kosárban lévő egyik termék jelenleg nem elérhető.";
  }
  if (status === 400) {
    return "Ellenőrizd a megadott nevet, e-mail címet és a kosár tételeit.";
  }
  return serverError || "A rendelés leadása nem sikerült. Próbáld újra később.";
}

function persistCart(items: CartEntry[]) {
  try {
    window.localStorage.setItem("bzs_cart", JSON.stringify(items));
    window.dispatchEvent(new StorageEvent("storage", { key: "bzs_cart" }));
  } catch {
    // ignore storage errors
  }
}

function ProductsContent() {
  const searchParams = useSearchParams();
  const initialCat = (searchParams.get("cat") as CategoryKey) || "all";
  const initialQuery = searchParams.get("q") || "";

  const [lightMode, setLightMode] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);

  const [category, setCategory] = useState<CategoryKey>(
    CATEGORIES.some((c) => c.id === initialCat) ? initialCat : "all"
  );
  const [colorFilter, setColorFilter] = useState<ColorKey | "all">("all");
  const [sizeFilter, setSizeFilter] = useState<string>("all");
  const [query, setQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">(
    "featured"
  );

  const [cardColors, setCardColors] = useState<Record<string, ColorKey>>({});
  const [dbProductsBySlug, setDbProductsBySlug] = useState<
    Record<string, ApiProduct>
  >({});

  const [modalProduct, setModalProduct] = useState<ProductItem | null>(null);
  const [modalColor, setModalColor] = useState<ColorKey>("fekete");
  const [modalSize, setModalSize] = useState<string>("L");
  const [modalView, setModalView] = useState<"front" | "back">("front");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const [favorites, setFavorites] = useState<string[]>([]);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<{
    id: string;
    totalCents: number;
  } | null>(null);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem("bzs_products_theme");
      if (savedTheme === "light") setLightMode(true);
      const savedCart = window.localStorage.getItem("bzs_cart");
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const savedFavs = window.localStorage.getItem("bzs_favorites");
      if (savedFavs) {
        const parsed = JSON.parse(savedFavs);
        if (Array.isArray(parsed)) setFavorites(parsed);
      }
    } catch {
      // ignore storage errors
    }

    function handleStorage(e: StorageEvent) {
      if (e.key !== "bzs_cart") return;
      try {
        const raw = window.localStorage.getItem("bzs_cart");
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) setCart(parsed);
      } catch {
        // ignore
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/products", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { products?: ApiProduct[] };
        if (cancelled || !Array.isArray(data.products)) return;
        const map: Record<string, ApiProduct> = {};
        for (const p of data.products) {
          map[p.slug] = p;
        }
        setDbProductsBySlug(map);
      } catch {
        // fallback to static catalog
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("bzs_favorites", JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites]);

  function toggleLightMode() {
    setLightMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          "bzs_products_theme",
          next ? "light" : "dark"
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  useEffect(() => {
    const catParam = searchParams.get("cat") as CategoryKey | null;
    if (catParam && CATEGORIES.some((c) => c.id === catParam)) {
      setCategory(catParam);
    }
    const qParam = searchParams.get("q");
    if (qParam !== null) {
      setQuery(qParam);
    }
  }, [searchParams]);

  function getPriceFtForColor(item: ProductItem, color: ColorKey): number {
    const dbMatch = dbProductsBySlug[mapColorToSlug(color)];
    return dbMatch ? Math.round(dbMatch.priceCents / 100) : item.priceFt;
  }

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      const catOk = category === "all" || p.category === category;
      const activeCardColor = cardColors[p.id] ?? p.defaultColor;
      const colorOk =
        colorFilter === "all" ||
        p.defaultColor === colorFilter ||
        activeCardColor === colorFilter;
      const sizeOk = sizeFilter === "all" || p.sizes.includes(sizeFilter);
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q);
      return catOk && colorOk && sizeOk && qOk;
    });

    if (sortBy === "price-asc")
      return [...list].sort((a, b) => a.priceFt - b.priceFt);
    if (sortBy === "price-desc")
      return [...list].sort((a, b) => b.priceFt - a.priceFt);
    return list;
  }, [category, colorFilter, sizeFilter, query, sortBy, cardColors]);

  function openModal(product: ProductItem, preferredColor?: ColorKey) {
    const color =
      preferredColor && product.colors.includes(preferredColor)
        ? preferredColor
        : cardColors[product.id] ?? product.defaultColor;
    setModalProduct(product);
    setModalColor(color);
    setModalSize(product.sizes.includes("L") ? "L" : product.sizes[0]);
    setModalView("front");
    setSizeGuideOpen(false);
    setOrderError(null);
  }

  function toggleFavorite(id: string) {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function addToCart(product: ProductItem, color: ColorKey, size: string) {
    const baseId = product.groupId ?? product.id;
    const slug = mapColorToSlug(color);
    const dbMatch = dbProductsBySlug[slug];
    const priceCents = dbMatch ? dbMatch.priceCents : product.priceFt * 100;
    const priceFt = Math.round(priceCents / 100);
    const key = `${baseId}-${color}-${size}`;
    const img = getProductImage(product, color, "front");

    setOrderSuccess(null);
    setOrderError(null);

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      const next = existing
        ? prev.map((item) =>
            item.key === key ? { ...item, qty: item.qty + 1 } : item
          )
        : [
            ...prev,
            {
              key,
              productId: dbMatch?.id,
              slug,
              name: `${product.name} (${size})`,
              color,
              size,
              priceFt,
              priceCents,
              image: img,
              qty: 1,
            },
          ];
      persistCart(next);
      return next;
    });

    setModalProduct(null);
    setCartOpen(true);
  }

  function updateQty(key: string, delta: number) {
    setOrderError(null);
    setCart((prev) => {
      const next = prev
        .map((item) =>
          item.key === key ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0);
      persistCart(next);
      return next;
    });
  }

  async function handleDrawerCheckout(e: FormEvent) {
    e.preventDefault();
    if (submittingOrder || cart.length === 0) return;

    setSubmittingOrder(true);
    setOrderError(null);
    setOrderSuccess(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          items: cart.map((item) => ({
            productId: item.productId,
            slug: item.slug,
            quantity: item.qty,
          })),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        order?: { id: string; totalCents: number };
      };

      if (!res.ok) {
        setOrderError(mapOrderErrorMessage(res.status, data.error));
        return;
      }

      if (data.order) {
        setOrderSuccess({
          id: data.order.id,
          totalCents: data.order.totalCents,
        });
      }

      setCart([]);
      persistCart([]);
      setCustomerName("");
      setCustomerEmail("");
    } catch {
      setOrderError("Hálózati hiba történt. Próbáld újra.");
    } finally {
      setSubmittingOrder(false);
    }
  }

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const cartTotal = cart.reduce((sum, i) => sum + i.priceFt * i.qty, 0);

  const modalFront = modalProduct
    ? getProductImage(modalProduct, modalColor, "front")
    : "";
  const modalBack = modalProduct?.images[modalColor]?.back;
  const modalDisplayed =
    modalView === "back" && modalBack ? modalBack : modalFront;

  const pageBg = lightMode
    ? "bg-white text-neutral-950"
    : "bg-[#070707] text-white";
  const borderCls = lightMode ? "border-neutral-200" : "border-white/10";
  const surfaceCls = lightMode ? "bg-neutral-100" : "bg-[#121212]";
  const cardBgCls = lightMode ? "bg-white" : "bg-[#0d0d0d]";
  const mutedTextCls = lightMode ? "text-neutral-500" : "text-white/55";
  const primaryBtnCls = lightMode
    ? "bg-neutral-950 text-white hover:bg-neutral-800"
    : "bg-white text-black hover:bg-neutral-200";
  const outlineBtnCls = lightMode
    ? "border-neutral-300 text-neutral-900 hover:border-neutral-950"
    : "border-white/20 text-white hover:border-white/50";

  const activeCategoryLabel =
    CATEGORIES.find((c) => c.id === category)?.label ?? "All Products";

  return (
    <div className={`min-h-screen transition-colors duration-300 ${pageBg}`}>
      <Header cartCount={cartCount} />

      <div
        className={`sticky top-16 z-30 border-b backdrop-blur ${borderCls} ${
          lightMode ? "bg-white/95" : "bg-[#070707]/95"
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleLightMode}
              title="Toggle light or dark BZS background"
              className={`group relative inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-black italic tracking-tighter transition ${borderCls} ${surfaceCls}`}
            >
              <span>BZS</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold not-italic tracking-normal ${
                  lightMode
                    ? "bg-neutral-950 text-white"
                    : "bg-white text-black"
                }`}
              >
                {lightMode ? "Light Mode" : "Dark Mode"}
              </span>
            </button>

            <h1 className="text-lg font-bold tracking-tight md:text-xl">
              {`${activeCategoryLabel} (${filteredProducts.length})`}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              className={`w-40 rounded-full border px-3.5 py-1.5 text-xs focus:outline-none sm:w-52 ${borderCls} ${surfaceCls}`}
            />

            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${outlineBtnCls}`}
            >
              {filtersOpen ? "Hide Filters" : "Filters"}
            </button>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "featured" | "price-asc" | "price-desc"
                )
              }
              aria-label="Sort products"
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold focus:outline-none ${borderCls} ${surfaceCls}`}
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${primaryBtnCls}`}
            >
              {`Cart (${cartCount})`}
            </button>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1440px] px-4 py-6 md:px-8">
        <div className="flex flex-col gap-7 lg:flex-row">
          {filtersOpen && (
            <aside className="w-full shrink-0 space-y-6 lg:w-60">
              <div className={`border-b pb-5 ${borderCls}`}>
                <h2 className="text-xs font-bold uppercase tracking-[0.16em]">
                  Categories
                </h2>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {CATEGORIES.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <li key={cat.id}>
                        <button
                          type="button"
                          onClick={() => setCategory(cat.id)}
                          className={`w-full text-left transition ${
                            active
                              ? "font-bold underline underline-offset-4"
                              : `${mutedTextCls} hover:opacity-100`
                          }`}
                        >
                          {cat.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className={`border-b pb-5 ${borderCls}`}>
                <h2 className="text-xs font-bold uppercase tracking-[0.16em]">
                  Color
                </h2>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setColorFilter("all")}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-semibold ${
                      colorFilter === "all"
                        ? primaryBtnCls
                        : `${borderCls} ${mutedTextCls}`
                    }`}
                  >
                    All
                  </button>
                  {(Object.keys(COLOR_META) as ColorKey[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColorFilter(c)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs ${
                        colorFilter === c
                          ? "border-current font-bold ring-1 ring-current"
                          : `${borderCls} ${mutedTextCls}`
                      }`}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-neutral-400/50"
                        style={{ backgroundColor: COLOR_META[c].swatch }}
                      />
                      <span className="truncate">{COLOR_META[c].label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em]">
                    Size
                  </h2>
                  {(category !== "all" ||
                    colorFilter !== "all" ||
                    sizeFilter !== "all" ||
                    query) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategory("all");
                        setColorFilter("all");
                        setSizeFilter("all");
                        setQuery("");
                      }}
                      className="text-xs underline underline-offset-4"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSizeFilter("all")}
                    className={`rounded-lg border py-1.5 text-xs font-semibold ${
                      sizeFilter === "all"
                        ? primaryBtnCls
                        : `${borderCls} ${mutedTextCls}`
                    }`}
                  >
                    All
                  </button>
                  {ALL_SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSizeFilter(s)}
                      className={`rounded-lg border py-1.5 text-xs font-semibold ${
                        sizeFilter === s
                          ? primaryBtnCls
                          : `${borderCls} ${mutedTextCls}`
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          )}

          <div className="flex-1">
            {filteredProducts.length === 0 ? (
              <div
                className={`rounded-2xl border p-12 text-center text-sm ${borderCls} ${surfaceCls}`}
              >
                No products match the selected filters.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((item) => {
                  const activeColor = cardColors[item.id] ?? item.defaultColor;
                  const frontImg = getProductImage(item, activeColor, "front");
                  const backImg = item.images[activeColor]?.back;
                  const isFav = favorites.includes(item.id);
                  const dbMatch = dbProductsBySlug[mapColorToSlug(activeColor)];
                  const displayPriceFt = getPriceFtForColor(item, activeColor);

                  return (
                    <article
                      key={item.id}
                      onClick={() => openModal(item, activeColor)}
                      className={`group cursor-pointer overflow-hidden rounded-2xl border transition ${borderCls} ${cardBgCls} hover:border-current/40`}
                    >
                      <div
                        className={`relative aspect-[4/5] overflow-hidden p-4 ${surfaceCls}`}
                      >
                        {item.badge && (
                          <span
                            className={`absolute left-3 top-3 z-10 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${
                              lightMode
                                ? "bg-neutral-950 text-white"
                                : "border border-white/15 bg-black/75 text-white"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(item.id);
                          }}
                          aria-label="Favorite"
                          className={`absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border text-xs transition ${
                            lightMode
                              ? "border-neutral-300 bg-white/90 text-neutral-900"
                              : "border-white/15 bg-black/70 text-white"
                          }`}
                        >
                          {isFav ? "♥" : "♡"}
                        </button>

                        <img
                          src={frontImg}
                          alt={item.name}
                          className={`h-full w-full object-contain transition duration-500 ${
                            backImg
                              ? "group-hover:opacity-0"
                              : "group-hover:scale-105"
                          }`}
                        />
                        {backImg && (
                          <img
                            src={backImg}
                            alt={`${item.name} back`}
                            className="pointer-events-none absolute inset-0 h-full w-full object-contain p-4 opacity-0 transition duration-500 group-hover:opacity-100"
                          />
                        )}
                      </div>

                      <div className="space-y-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold leading-snug">
                              {item.name}
                            </p>
                            <p className={`text-xs ${mutedTextCls}`}>
                              {item.subtitle}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-bold">
                            {formatFt(displayPriceFt)}
                          </span>
                        </div>

                        {dbMatch && (
                          <p className={`text-[11px] ${mutedTextCls}`}>
                            {dbMatch.stock > 0
                              ? `Stock: ${dbMatch.stock}`
                              : "Out of stock"}
                          </p>
                        )}

                        <div
                          className="flex items-center justify-between pt-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-1.5">
                            {item.colors.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() =>
                                  setCardColors((prev) => ({
                                    ...prev,
                                    [item.id]: c,
                                  }))
                                }
                                aria-label={COLOR_META[c].label}
                                className={`h-4 w-4 rounded-full border transition ${
                                  activeColor === c
                                    ? "scale-110 border-current ring-1 ring-current"
                                    : "border-neutral-400/50 opacity-75 hover:opacity-100"
                                }`}
                                style={{
                                  backgroundColor: COLOR_META[c].swatch,
                                }}
                              />
                            ))}
                          </div>
                          <span className={`text-[11px] font-medium ${mutedTextCls}`}>
                            {COLOR_META[activeColor].label}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {modalProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm md:p-6"
          onClick={() => setModalProduct(null)}
        >
          <div
            className={`relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl border p-5 md:p-7 ${borderCls} ${cardBgCls}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <button
                type="button"
                onClick={toggleLightMode}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${borderCls} ${surfaceCls}`}
              >
                {`BZS · ${lightMode ? "Light Mode" : "Dark Mode"}`}
              </button>
              <button
                type="button"
                onClick={() => setModalProduct(null)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${outlineBtnCls}`}
              >
                Close ✕
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col-reverse gap-3 sm:flex-row lg:col-span-7">
                <div className="flex gap-2 sm:w-20 sm:flex-col">
                  <button
                    type="button"
                    onClick={() => setModalView("front")}
                    className={`aspect-[4/5] w-20 overflow-hidden rounded-xl border p-1 ${surfaceCls} ${
                      modalView === "front"
                        ? "border-current ring-1 ring-current"
                        : `${borderCls} opacity-70`
                    }`}
                  >
                    <img
                      src={modalFront}
                      alt={`${modalProduct.name} front`}
                      className="h-full w-full object-contain"
                    />
                  </button>
                  {modalBack && (
                    <button
                      type="button"
                      onClick={() => setModalView("back")}
                      className={`aspect-[4/5] w-20 overflow-hidden rounded-xl border p-1 ${surfaceCls} ${
                        modalView === "back"
                          ? "border-current ring-1 ring-current"
                          : `${borderCls} opacity-70`
                      }`}
                    >
                      <img
                        src={modalBack}
                        alt={`${modalProduct.name} back`}
                        className="h-full w-full object-contain"
                      />
                    </button>
                  )}
                </div>

                <div
                  className={`relative aspect-[4/5] max-h-[500px] flex-1 overflow-hidden rounded-2xl border p-5 ${borderCls} ${surfaceCls}`}
                >
                  <img
                    src={modalDisplayed}
                    alt={modalProduct.name}
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>

              <div className="space-y-4 lg:col-span-5">
                <div>
                  {modalProduct.badge && (
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-500">
                      {modalProduct.badge}
                    </p>
                  )}
                  <h2 className="mt-0.5 text-2xl font-black tracking-tight">
                    {`BZS Archive Tee – ${COLOR_META[modalColor].label}`}
                  </h2>
                  <p className={`text-xs ${mutedTextCls}`}>
                    {modalProduct.subtitle}
                  </p>
                  <p className="mt-2 text-xl font-bold">
                    {formatFt(getPriceFtForColor(modalProduct, modalColor))}
                  </p>
                  <p className="mt-1 text-xs text-amber-500">
                    ★★★★★{" "}
                    <span className={mutedTextCls}>
                      {`(${modalProduct.reviewsCount} reviews)`}
                    </span>
                  </p>
                </div>

                <p className="text-sm leading-relaxed">
                  {modalProduct.description}
                </p>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold uppercase tracking-wider">
                      Color
                    </span>
                    <span className={mutedTextCls}>
                      {COLOR_META[modalColor].label}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {modalProduct.colors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => {
                          setModalColor(color);
                          setModalView("front");
                          if (modalProduct.groupId === "bzs-polo") {
                            const match = PRODUCTS.find(
                              (p) =>
                                p.groupId === "bzs-polo" &&
                                p.defaultColor === color
                            );
                            if (match) setModalProduct(match);
                          }
                        }}
                        aria-label={COLOR_META[color].label}
                        className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                          modalColor === color
                            ? "border-current ring-2 ring-current/40"
                            : "border-neutral-400/50"
                        }`}
                      >
                        <span
                          className="h-5 w-5 rounded-full"
                          style={{ backgroundColor: COLOR_META[color].swatch }}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold uppercase tracking-wider">
                      Select Size
                    </span>
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen((v) => !v)}
                      className="underline underline-offset-4"
                    >
                      Size Guide
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {modalProduct.sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setModalSize(size)}
                        className={`rounded-xl border py-2 text-xs font-bold transition ${
                          modalSize === size
                            ? primaryBtnCls
                            : `${borderCls} ${surfaceCls}`
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                  {sizeGuideOpen && (
                    <p className={`text-xs ${mutedTextCls}`}>
                      {modalProduct.fitNote}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    addToCart(modalProduct, modalColor, modalSize)
                  }
                  className={`w-full rounded-full py-3 text-xs font-bold uppercase tracking-wider transition ${primaryBtnCls}`}
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          onClick={() => setCartOpen(false)}
        >
          <div
            className={`flex h-full w-full max-w-md flex-col justify-between border-l p-6 ${borderCls} ${cardBgCls}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4 overflow-y-auto pr-1">
              <div className="flex items-center justify-between border-b pb-4">
                <h2 className="text-base font-bold uppercase tracking-wider">
                  {`Cart (${cartCount})`}
                </h2>
                <div className="flex items-center gap-3">
                  <Link
                    href="/cart"
                    className="text-xs underline underline-offset-4"
                  >
                    Full /cart
                  </Link>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="text-xs font-semibold"
                  >
                    Close ✕
                  </button>
                </div>
              </div>

              {orderSuccess && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-300">
                  Rendelés leadva! ID:{" "}
                  <strong className="font-mono">{orderSuccess.id}</strong> ·{" "}
                  <strong>
                    {formatFt(Math.round(orderSuccess.totalCents / 100))}
                  </strong>
                </div>
              )}

              {cart.length === 0 ? (
                <p className={`text-sm ${mutedTextCls}`}>
                  A kosarad jelenleg üres.
                </p>
              ) : (
                <div className="space-y-3">
                  {cart.map((entry) => (
                    <div
                      key={entry.key}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${borderCls} ${surfaceCls}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={entry.image}
                          alt={entry.name}
                          className="h-12 w-12 rounded-lg object-contain bg-black/20 p-1"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">
                            {entry.name}
                          </p>
                          <p className={`text-[11px] ${mutedTextCls}`}>
                            {COLOR_META[entry.color].label} · {formatFt(entry.priceFt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQty(entry.key, -1)}
                          className="rounded border px-2 py-0.5 text-xs font-bold"
                        >
                          −
                        </button>
                        <span className="w-5 text-center text-xs font-bold">
                          {entry.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(entry.key, 1)}
                          className="rounded border px-2 py-0.5 text-xs font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <form
                onSubmit={handleDrawerCheckout}
                className={`mt-4 space-y-3 border-t pt-4 ${borderCls}`}
              >
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>Total</span>
                  <span>{formatFt(cartTotal)}</span>
                </div>

                <input
                  type="text"
                  required
                  minLength={2}
                  disabled={submittingOrder}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Teljes név"
                  className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${borderCls} ${surfaceCls}`}
                />

                <input
                  type="email"
                  required
                  disabled={submittingOrder}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="E-mail cím"
                  className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${borderCls} ${surfaceCls}`}
                />

                {orderError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                    {orderError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingOrder}
                  className={`w-full rounded-full py-2.5 text-xs font-bold uppercase tracking-wider transition disabled:opacity-60 ${primaryBtnCls}`}
                >
                  {submittingOrder ? "Küldés..." : "Rendelés leadása"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070707] p-10 text-sm text-white/60">
          Loading collection...
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
