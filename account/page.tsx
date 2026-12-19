"use client";

import { FormEvent, useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

type Gender = "FEMALE" | "MALE" | "OTHER" | "PREFER_NOT_TO_SAY";

interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  postalCode: string | null;
  city: string | null;
  addressLine: string | null;
  gender: Gender;
}

export default function AccountPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"login" | "register">("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [city, setCity] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [gender, setGender] = useState<Gender>("PREFER_NOT_TO_SAY");

  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function hydrateForm(u: UserProfile) {
    setFullName(u.fullName);
    setEmail(u.email);
    setPhone(u.phone ?? "");
    setPostalCode(u.postalCode ?? "");
    setCity(u.city ?? "");
    setAddressLine(u.addressLine ?? "");
    setGender(u.gender);
  }

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = (await res.json()) as { user: UserProfile | null };
        if (data.user) {
          setUser(data.user);
          hydrateForm(data.user);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);

    const endpoint =
      mode === "register" ? "/api/auth/register" : "/api/auth/login";
    const payload =
      mode === "register"
        ? {
            fullName,
            email,
            password,
            phone,
            postalCode,
            city,
            addressLine,
            gender,
          }
        : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        user?: UserProfile;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error || "Sikertelen művelet.");
        return;
      }
      setUser(data.user);
      hydrateForm(data.user);
      setPassword("");
      setMessage(
        mode === "register" ? "Fiók létrehozva!" : "Sikeres bejelentkezés!"
      );
    } catch {
      setError("Hálózati hiba történt.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          postalCode,
          city,
          addressLine,
          gender,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        user?: UserProfile;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error || "Nem sikerült menteni.");
        return;
      }
      setUser(data.user);
      hydrateForm(data.user);
      setMessage("Profiladatok frissítve.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setPassword("");
    setMessage("Kijelentkezve.");
  }

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <Header />

      <main className="mx-auto max-w-xl px-5 py-12">
        <h1 className="text-3xl font-black uppercase tracking-tight">
          {user ? "Fiókom" : mode === "login" ? "Bejelentkezés" : "Regisztráció"}
        </h1>

        {message && (
          <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-6 text-sm text-white/60">Betöltés...</p>
        ) : user ? (
          <form
            onSubmit={handleProfileSave}
            className="mt-6 space-y-4 rounded-2xl border border-white/10 bg-[#0d0d0d] p-6"
          >
            <p className="text-xs text-white/60">
              Bejelentkezve: <strong>{user.email}</strong>
            </p>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Teljes név"
              className="w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Telefonszám (pl. +36 30 123 4567)"
              className="w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="Irányítószám"
                className="rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
              />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Város"
                className="rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
              />
            </div>
            <input
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="Utca, házszám, emelet/ajtó"
              className="w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
            />
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
              className="w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
            >
              <option value="PREFER_NOT_TO_SAY">Nem: Nem kívánom megadni</option>
              <option value="FEMALE">Nem: Nő</option>
              <option value="MALE">Nem: Férfi</option>
              <option value="OTHER">Nem: Egyéb</option>
            </select>
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-full bg-white py-2.5 text-xs font-bold uppercase text-black"
              >
                Mentés
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full border border-white/20 px-5 py-2.5 text-xs font-bold uppercase"
              >
                Kilépés
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#0d0d0d] p-6">
            <div className="mb-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`flex-1 rounded-full py-2 text-xs font-bold uppercase ${
                  mode === "login" ? "bg-white text-black" : "bg-white/10"
                }`}
              >
                Bejelentkezés
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className={`flex-1 rounded-full py-2 text-xs font-bold uppercase ${
                  mode === "register" ? "bg-white text-black" : "bg-white/10"
                }`}
              >
                Regisztráció
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {mode === "register" && (
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Teljes név"
                  className="w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="E-mail cím"
                className="w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
              />
              <input
                type="password"
                required
                minLength={mode === "register" ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Jelszó (regisztrációnál min. 8 karakter)"
                className="w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
              />

              {mode === "register" && (
                <>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Telefonszám"
                    className="w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="Irányítószám"
                      className="rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
                    />
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Város"
                      className="rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
                    />
                  </div>
                  <input
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="Lakcím (utca, házszám)"
                    className="w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
                  />
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className="w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-sm"
                  >
                    <option value="PREFER_NOT_TO_SAY">Nem: Nem kívánom megadni</option>
                    <option value="FEMALE">Nem: Nő</option>
                    <option value="MALE">Nem: Férfi</option>
                    <option value="OTHER">Nem: Egyéb</option>
                  </select>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-white py-3 text-xs font-bold uppercase text-black"
              >
                {submitting
                  ? "Feldolgozás..."
                  : mode === "register"
                  ? "Regisztráció"
                  : "Bejelentkezés"}
              </button>
            </form>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
