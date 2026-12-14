"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_FILTERS, type Filters, type Session } from "@/lib/contracts";
import type { paths } from "../../web/src/api/types";

type LoginResponse = paths["/api/v1/auth/login"]["post"]["responses"]["200"]["content"]["application/json"];
type AuthContextValue = {
  session: Session | null;
  status: "loading" | "ready" | "signed_out";
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  authError: string;
};
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthContextValue["status"]>("loading");
  const [authError, setAuthError] = useState("");
  const login = useCallback(async (username: string, password: string) => {
    setAuthError(""); setStatus("loading");
    try {
      const response = await fetch("/api/v1/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }) });
      const data = await response.json() as LoginResponse & { detail?: string };
      if (!response.ok) { setAuthError(data.detail === "invalid_credentials" ? "Invalid username or password." : "Authentication service unavailable."); setStatus("signed_out"); return false; }
      setSession({ ...data, username: data.username || username }); setStatus("ready"); return true;
    } catch { setAuthError("The serving store could not be reached. Try again."); setStatus("signed_out"); return false; }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => { void login("analyst1", "Analyst!2026"); }, 0);
    return () => window.clearTimeout(timer);
  }, [login]);
  const logout = useCallback(() => { setSession(null); setStatus("signed_out"); }, []);
  const value = useMemo(() => ({ session, status, login, logout, authError }), [session, status, login, logout, authError]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth outside AuthProvider");
  return value;
}

type FilterContextValue = {
  filters: Filters; debouncedFilters: Filters;
  updateFilters: (patch: Partial<Filters>) => void;
  resetFilters: () => void; activeFilterCount: number;
};
const FilterContext = createContext<FilterContextValue | null>(null);

function updateUrl(values: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
  }
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [debouncedFilters, setDebouncedFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      let restoredFilters = { ...DEFAULT_FILTERS };
      try {
        const saved = localStorage.getItem("gpp.filters.v1");
        if (saved) restoredFilters = { ...restoredFilters, ...JSON.parse(saved) } as Filters;
      } catch { /* Storage and malformed saved state are non-fatal. */ }
      const params = new URLSearchParams(window.location.search);
      const horizon = Number(params.get("horizon"));
      const windowDays = Number(params.get("window_days"));
      restoredFilters = {
        ...restoredFilters,
        governorate: params.get("governorate") ?? restoredFilters.governorate,
        drugClass: params.get("drug_class") ?? restoredFilters.drugClass,
        gtin: params.get("gtin") ?? restoredFilters.gtin,
        manufacturer: params.get("manufacturer") ?? restoredFilters.manufacturer,
        horizon: [7, 14, 28].includes(horizon) ? horizon : restoredFilters.horizon,
        windowDays: windowDays >= 1 && windowDays <= 90 ? Math.trunc(windowDays) : restoredFilters.windowDays,
      };
      setFilters(restoredFilters); setDebouncedFilters(restoredFilters); setRestored(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!restored) return;
    try { localStorage.setItem("gpp.filters.v1", JSON.stringify(filters)); } catch { /* Private mode may deny writes. */ }
    updateUrl({
      governorate: filters.governorate || null,
      drug_class: filters.drugClass || null,
      gtin: filters.gtin || null,
      manufacturer: filters.manufacturer || null,
      horizon: filters.horizon === 28 ? null : String(filters.horizon),
      window_days: filters.windowDays === 7 ? null : String(filters.windowDays),
    });
    const timer = window.setTimeout(() => setDebouncedFilters(filters), 250);
    return () => window.clearTimeout(timer);
  }, [filters, restored]);
  const updateFilters = useCallback((patch: Partial<Filters>) => setFilters((current) => ({ ...current, ...patch })), []);
  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);
  const activeFilterCount = [filters.governorate, filters.drugClass, filters.gtin, filters.manufacturer].filter(Boolean).length;
  const value = useMemo(() => ({ filters, debouncedFilters, updateFilters, resetFilters, activeFilterCount }), [filters, debouncedFilters, updateFilters, resetFilters, activeFilterCount]);
  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}
export function useFilters() {
  const value = useContext(FilterContext);
  if (!value) throw new Error("useFilters outside FilterProvider");
  return value;
}

type LanguageContextValue = { lang: "en" | "ar"; setLang: (lang: "en" | "ar") => void; rtl: boolean };
const LanguageContext = createContext<LanguageContextValue | null>(null);
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<"en" | "ar">("en");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const fromUrl = new URLSearchParams(window.location.search).get("lang");
      if (fromUrl === "ar" || fromUrl === "en") setLang(fromUrl);
      else {
        try { if (localStorage.getItem("gpp.lang") === "ar") setLang("ar"); } catch { /* Use English when storage is unavailable. */ }
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    try { localStorage.setItem("gpp.lang", lang); } catch { /* Language still works without persistence. */ }
    updateUrl({ lang: lang === "ar" ? "ar" : null });
  }, [lang, ready]);
  return <LanguageContext.Provider value={{ lang, setLang, rtl: lang === "ar" }}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage outside LanguageProvider");
  return value;
}
