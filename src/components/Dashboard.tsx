"use client";

import { Activity, ArrowDown, ArrowRight, BookOpenCheck, Boxes, CheckCircle2, ChevronDown, CircleUserRound, Database, FileClock, GitBranch, Globe2, Languages, LockKeyhole, LogOut, Menu, Network, Pill, ShieldCheck, Sparkles, X } from "lucide-react";
import dynamic from "next/dynamic";
import { MotionConfig, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AuthProvider, FilterProvider, LanguageProvider, useAuth, useFilters, useLanguage } from "@/components/providers";
import { useApi } from "@/components/use-api";
import AlertsView from "@/components/AlertsView";
import FilterBar from "@/components/FilterBar";
import ReportsView from "@/components/ReportsView";
import RiskExplorer from "@/components/RiskExplorer";
import TraceView from "@/components/TraceView";
import { ErrorCard, LiveMark, ProvenanceBadge, SecureMark } from "@/components/ui";
import { filterQuery, type Alert, type Catalog, type Kpis, type MapRiskRow, type Session } from "@/lib/contracts";

const GovernorateMap = dynamic(() => import("@/components/GovernorateMap"), {
  ssr: false,
  loading: () => <div className="map-shell map-loading"><span /><p>Loading the map engine…</p></div>,
});

function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? "compact" : ""}`}><span className="brand-symbol"><Pill size={compact ? 20 : 24} strokeWidth={2.2} /></span><span><strong>DAWAA<span> / دواء</span></strong>{!compact && <small>National medicines shortage watch</small>}</span></div>;
}

function BootScreen() {
  return <main className="boot-screen"><div className="boot-orbit"><Brand /><span /><span /><span /></div><p>Establishing a memory-only analyst session</p><div className="boot-progress"><i /></div><small>PostgreSQL serving store · no lake joins</small></main>;
}

function LoginScreen() {
  const { login, authError, status } = useAuth();
  const [username, setUsername] = useState("analyst1");
  const [password, setPassword] = useState("Analyst!2026");
  function submit(event: FormEvent) { event.preventDefault(); void login(username, password); }
  return <main className="login-screen"><section className="login-story"><Brand /><div><span className="eyebrow">GPP · NATIONAL ACADEMIC PoC</span><h1>Medicine supply,<br /><em>made visible.</em></h1><p>A unified operational picture of pharmaceutical availability, traceability, and predicted shortage risk across Egypt&apos;s PoC governorates.</p><ProvenanceBadge dark /></div><div className="login-contract"><span><Database size={17} />27 ADM1 polygons</span><span><GitBranch size={17} />148 essential trade items</span><span><ShieldCheck size={17} />Stored-tier integrity</span></div></section><section className="login-panel"><div><span className="eyebrow">SECURE COMMAND ACCESS</span><h2>Enter DawaaWatch</h2><p>Select a PoC role or use its credentials. JWTs are held in memory only.</p></div><form onSubmit={submit}><label>Username<input name="username" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" /></label><label>Password<input name="password" type="password" spellCheck={false} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>{authError && <div className="login-error" role="alert">{authError}</div>}<button className="primary-button" disabled={status === "loading"}>{status === "loading" ? "Verifying…" : "Sign in"}<ArrowRight size={17} /></button></form><div className="demo-accounts"><span>Demo RBAC paths</span><button onClick={() => { setUsername("analyst1"); setPassword("Analyst!2026"); }}><strong>EDA analyst</strong><small>Reads · acknowledge · reports</small></button><button onClick={() => { setUsername("pharm1"); setPassword("Pharm!2026"); }}><strong>Pharmacist</strong><small>Reads only · visible 403 controls</small></button><button onClick={() => { setUsername("admin"); setPassword("Admin!2026"); }}><strong>Administrator</strong><small>Full dashboard permissions</small></button></div></section></main>;
}

function ArchitectureScene() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const pathOffset = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const hubScale = useTransform(scrollYProgress, [0, 0.7], [0.65, 1]);
  const hubRadius = useTransform(scrollYProgress, [0, 0.7], [80, 18]);
  const sourceScale = useTransform(scrollYProgress, [0, 0.6], [0.9, 1]);
  return <section ref={ref} className="architecture-section content-section"><div className="architecture-copy"><span className="eyebrow">P12 + P14 / READ-SIDE ARCHITECTURE</span><h2>From synthetic signals<br />to an <em>auditable decision.</em></h2><p>The dashboard is deliberately boring where it matters. It reads denormalized PostgreSQL projections, never joins the lake at request time, and can run before Kafka, Spark, or a learned model exists.</p><div className="architecture-notes"><div><BookOpenCheck size={19} /><span><strong>Baseline before model</strong><small>Trailing 28-day moving average · seed 42 · model-run registry</small></span></div><div><ShieldCheck size={19} /><span><strong>One threshold table</strong><small>Tiers are written upstream and rendered verbatim by every client</small></span></div><div><LockKeyhole size={19} /><span><strong>Read-only by construction</strong><small>The sole dashboard write is alert acknowledgement plus audit_log</small></span></div></div></div><div className="lineage-stage"><svg viewBox="0 0 620 360" preserveAspectRatio="none" aria-hidden="true"><motion.path pathLength={1} d="M105 80 C105 185 250 145 310 245" style={{ strokeDashoffset: reduced ? 0 : pathOffset, strokeDasharray: "1" }} /><motion.path pathLength={1} d="M310 80 C310 150 310 170 310 245" style={{ strokeDashoffset: reduced ? 0 : pathOffset, strokeDasharray: "1" }} /><motion.path pathLength={1} d="M515 80 C515 185 370 145 310 245" style={{ strokeDashoffset: reduced ? 0 : pathOffset, strokeDasharray: "1" }} /></svg><motion.div className="lineage-node node-a" style={{ scale: reduced ? 1 : sourceScale }}><Activity size={20} /><span>Synthetic operations</span><small>telemetry + dispensing</small></motion.div><motion.div className="lineage-node node-b" style={{ scale: reduced ? 1 : sourceScale }}><Sparkles size={20} /><span>MA baseline</span><small>3 horizons · seed 42</small></motion.div><motion.div className="lineage-node node-c" style={{ scale: reduced ? 1 : sourceScale }}><Boxes size={20} /><span>Reference master</span><small>INN + GTIN + ADM1</small></motion.div><motion.div className="lineage-hub" style={{ scale: reduced ? 1 : hubScale, borderRadius: reduced ? 18 : hubRadius }}><Database size={26} /><strong>risk_scores</strong><span>denormalized read model</span><i>Serving store</i></motion.div><div className="lineage-output"><span>MAP</span><span>KPIs</span><span>ALERTS</span><span>PDF / CSV</span></div></div></section>;
}

function DashboardInner({ session }: { session: Session }) {
  const { login, logout } = useAuth();
  const { filters, debouncedFilters, updateFilters } = useFilters();
  const { lang, setLang } = useLanguage();
  const reduced = useReducedMotion();
  const [accountOpen, setAccountOpen] = useState(false);
  const accountTrigger = useRef<HTMLButtonElement>(null);
  const accountDialog = useRef<HTMLElement>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState("");
  const hero = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll();
  const heroScroll = useScroll({ target: hero, offset: ["start start", "end start"] });
  const mapY = useTransform(heroScroll.scrollYProgress, [0, 1], [0, reduced ? 0 : 120]);
  const mapScale = useTransform(heroScroll.scrollYProgress, [0, 1], [1, reduced ? 1 : 0.87]);
  const heroTextY = useTransform(heroScroll.scrollYProgress, [0, 1], [0, reduced ? 0 : 65]);
  const mapPath = session ? `/api/v1/map/risk?${filterQuery(debouncedFilters, false)}` : null;
  const kpiPath = session ? `/api/v1/kpis?${filterQuery(debouncedFilters)}` : null;
  const alertPath = session ? `/api/v1/alerts?${filterQuery(debouncedFilters)}&limit=50` : null;
  const map = useApi<MapRiskRow[]>(mapPath);
  const kpis = useApi<Kpis>(kpiPath);
  const alerts = useApi<Alert[]>(alertPath);
  const catalog = useApi<Catalog>(session ? "/api/v1/catalog" : null);
  const selectGovernorate = useCallback((name: string) => {
    updateFilters({ governorate: name });
    window.setTimeout(() => document.getElementById("risks")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }), 90);
  }, [updateFilters, reduced]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 5000); return () => window.clearTimeout(timer); }, [toast]);
  useEffect(() => {
    if (!accountOpen) return;
    const trigger = accountTrigger.current;
    const dialog = accountDialog.current;
    const selector = "button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex='-1'])";
    const frame = requestAnimationFrame(() => dialog?.querySelector<HTMLElement>(selector)?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setAccountOpen(false); return; }
      if (event.key !== "Tab" || !dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(selector));
      const first = focusable[0]; const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame); document.removeEventListener("keydown", onKeyDown);
      trigger?.focus({ preventScroll: true });
    };
  }, [accountOpen]);
  const kpi = kpis.data;
  const scoredAt = map.data?.find((row) => row.scored_at)?.scored_at;
  const nav = [["overview", "Overview"], ["risks", "Risk registry"], ["trace", "Traceability"], ["alerts", "Alerts"], ["reports", "Reports"]];
  return <div className="dashboard-shell">
    <a href="#main" className="skip-link">Skip to main content</a>
    <motion.div className="scroll-progress" style={{ scaleX: scrollYProgress }} />
    <header className="app-header"><a href="#overview" className="brand-link" title="DawaaWatch national medicines overview"><Brand compact /></a><nav className={mobileNav ? "open" : ""} aria-label="Dashboard sections">{nav.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setMobileNav(false)}>{label}{id === "alerts" && kpi?.active_alerts ? <span>{kpi.active_alerts}</span> : null}</a>)}</nav><div className="header-actions"><span className="header-simulated">SIMULATED DATA</span><LiveMark /><button className="language-button" onClick={() => setLang(lang === "en" ? "ar" : "en")} aria-label="Switch interface language"><Languages size={16} /><span>{lang === "en" ? "العربية" : "English"}</span></button><div className="account-wrap"><button ref={accountTrigger} className="account-button" aria-label={`Account: ${session.username}, ${session.role.replace("eda_", "")}. Switch role or sign out`} onClick={() => setAccountOpen(true)}><CircleUserRound size={19} /><span>{session.username}<small>{session.role.replace("eda_", "")}</small></span><ChevronDown size={14} /></button></div><button className="mobile-menu" onClick={() => setMobileNav((v) => !v)} aria-label="Toggle navigation"><Menu size={20} /></button></div></header>
    <FilterBar catalog={catalog.data} />
    <main id="main" tabIndex={-1}>
      <section ref={hero} id="overview" className="hero-section">
        <div className="hero-grid-bg" aria-hidden="true" />
        <motion.div className="hero-copy" style={{ y: heroTextY }}>
          <div className="hero-badges"><span className="poc-badge"><i />NATIONAL PoC · EGYPT</span><ProvenanceBadge /></div>
          <h1>National supply.<br /><em>One clear picture.</em></h1>
          <p>Live-read pharmaceutical resilience across <strong><bdi>Cairo, Alexandria, and Qena</bdi></strong>—with all 27 governorates kept honestly in view.</p>
          <div className="hero-actions"><a className="primary-button" href="#risks">Explore risk registry<ArrowRight size={17} /></a><a className="text-link" href="#trace">Trace a consignment<GitBranch size={16} /></a></div>
          <div className="hero-freshness">
            <div><SecureMark /><span>PostgreSQL 17 read models</span></div>
            <div><FileClock size={14} /><span>{scoredAt ? `Scored ${new Date(scoredAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}` : "Reading latest model run"}</span></div>
            <div><GitBranch size={14} /><span className="mono">{catalog.data?.model_run?.model_run_id || "mlrun_loading"}</span></div>
          </div>
        </motion.div>
        <motion.div className="hero-map-wrap" style={{ y: mapY, scale: mapScale }}><div className="map-card-heading"><div><span className="eyebrow">FR-13 · {debouncedFilters.horizon}-DAY HORIZON</span><h2>Governorate risk field<span lang="ar">خريطة مخاطر المحافظات</span></h2></div><span className="weather-key">WEATHER-MAP VIEW</span></div><GovernorateMap rows={map.data} selected={filters.governorate} onSelect={selectGovernorate} loading={map.loading} error={map.error} retry={map.reload} /><div className="map-card-foot"><span><a href="https://www.geoboundaries.org" target="_blank" rel="noreferrer">geoBoundaries</a> / <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OSM contributors</a> · ODbL 1.0</span><span>Latest stored cell · zoom, pan, click to drill down</span></div></motion.div>
        <div className="kpi-strip"><article className="kpi-primary"><span>Essential-medicine availability<small>Green + yellow ÷ scored cells</small></span><strong>{kpi ? `${(kpi.availability_rate * 100).toFixed(1)}%` : "—"}</strong><div className="kpi-meter"><i style={{ width: `${(kpi?.availability_rate || 0) * 100}%` }} /></div><small>{kpi ? `${kpi.available_cells.toLocaleString()} of ${kpi.total_cells.toLocaleString()} cells available` : "Aggregating live risk_scores"}</small></article><article><span>At-risk governorates<small>≥1 red cell in current scope</small></span><strong>{kpi?.n_at_risk ?? "—"}<b> / {kpi?.n_in_poc ?? 3}</b></strong><p>{filters.governorate || "Cairo · Alexandria · Qena"}</p></article><article><span>Active alerts<small>{debouncedFilters.windowDays}-day scoped window</small></span><strong>{kpi?.active_alerts ?? "—"}</strong><p>{alerts.data?.filter((a) => a.severity === "critical" && !a.acknowledged_by).length ?? "—"} unacknowledged critical</p></article><article><span>Monitored trade items<small>Essential list · INN + GTIN</small></span><strong>{kpi?.monitored_medicines ?? "—"}</strong><p>{kpi ? `${kpi.n_governorates_reported} ADM1 · ${kpi.n_in_poc} in PoC` : "Live table count"}</p></article></div>{kpis.error && <div className="kpi-error"><ErrorCard title="National KPIs could not be updated" error={kpis.error} retry={kpis.reload} /></div>}<a href="#risks" className="scroll-cue"><span>Scroll to operational views</span><ArrowDown size={15} /></a>
      </section>
      <div className="section-frame"><RiskExplorer kpis={kpis.data} mapRows={map.data} /></div>
      <div className="section-frame"><TraceView /></div>
      <div className="section-frame"><AlertsView alerts={alerts.data} setAlerts={alerts.setData} loading={alerts.loading} error={alerts.error} reload={alerts.reload} notify={setToast} /></div>
      <div className="section-frame"><ReportsView kpis={kpis.data} alerts={alerts.data} /></div>
      <ArchitectureScene />
    </main>
    <footer className="app-footer"><div><Brand /><p>National Unified Pharmaceutical Supply Chain Monitoring and Shortage Prediction System · Academic proof of concept.</p></div><div className="footer-contract"><span><CheckCircle2 size={15} />GPP-POD-DASH-1.0</span><span><Network size={15} />P14 · no request-time lake joins</span><span><Globe2 size={15} />WCAG 2.2 AA · bilingual</span></div><p className="footer-disclaimer">Metrics measure recovery of the simulator&apos;s dynamics, not validated real-world shortage prediction.</p></footer>
    {accountOpen && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setAccountOpen(false); }}><motion.section ref={accountDialog} className="account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title" initial={{ opacity: 0, scale: 0.94, y: 15 }} animate={{ opacity: 1, scale: 1, y: 0 }}><button className="modal-close" onClick={() => setAccountOpen(false)} aria-label="Close account dialog"><X size={18} /></button><span className="eyebrow">MEMORY-ONLY JWT · 60 MINUTES</span><h2 id="account-title">Switch PoC role</h2><p>Test the same live views under each RBAC boundary. Switching replaces the in-memory token and re-fetches every view.</p><div className="role-options"><button onClick={() => { void login("analyst1", "Analyst!2026"); setAccountOpen(false); }}><span><strong>EDA analyst</strong><small>analyst1 · acknowledge + reports</small></span>{session.role === "eda_analyst" && <CheckCircle2 size={18} />}</button><button onClick={() => { void login("pharm1", "Pharm!2026"); setAccountOpen(false); }}><span><strong>Pharmacist</strong><small>pharm1 · reads only, 403 on writes/reports</small></span>{session.role === "pharmacist" && <CheckCircle2 size={18} />}</button><button onClick={() => { void login("admin", "Admin!2026"); setAccountOpen(false); }}><span><strong>Administrator</strong><small>admin · full dashboard permissions</small></span>{session.role === "admin" && <CheckCircle2 size={18} />}</button></div><div className="current-token"><span>Signed in as <strong>{session.username}</strong></span><code>{session.role}</code></div><button className="logout-button" onClick={() => { logout(); setAccountOpen(false); }}><LogOut size={16} />Sign out and clear memory token</button></motion.section></div>}
    {toast && <motion.div className="toast" role="status" initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}><CheckCircle2 size={18} /><span>{toast}</span><button onClick={() => setToast("")} aria-label="Dismiss notification"><X size={15} /></button></motion.div>}
  </div>;
}

function DashboardGate() {
  const { session, status } = useAuth();
  if (status === "loading") return <BootScreen />;
  if (!session) return <LoginScreen />;
  return <DashboardInner session={session} />;
}

export default function Dashboard() { return <MotionConfig reducedMotion="user"><LanguageProvider><AuthProvider><FilterProvider><DashboardGate /></FilterProvider></AuthProvider></LanguageProvider></MotionConfig>; }
