"use client";
import { useEffect, useState } from "react";
import {
  CARE_KEY, CASE_STARTER, GITHUB_USER, GSPACE_DIRECTORY, PORTFOLIO_ADMIN_URL, SYNC_SOURCES,
  coursePct, fillTemplate, inactiveStage, overallPct, parseCourses, parsePolicy,
  parseTemplates, parseTestimonials, perfGrade, validHttps, validOverleaf,
  type CourseProgress, type InactivePolicy, type Template, type Testimonial,
} from "@/lib/care";
import { readPrefs } from "@/lib/prefs";

interface CareState {
  overleaf: string; pdf: string; templates: Template[]; replies: Template[];
  courses: CourseProgress[]; testimonials: Testimonial[]; policy: InactivePolicy;
  syncChecked: Record<string, string>; lastActive: string;
}
const empty: CareState = { overleaf: "", pdf: "", templates: [], replies: [], courses: [], testimonials: [], policy: parsePolicy(null), syncChecked: {}, lastActive: "" };
const load = (): CareState => {
  try {
    const raw = JSON.parse(localStorage.getItem(CARE_KEY) || "{}") as Record<string, unknown>;
    return {
      overleaf: validOverleaf(raw.overleaf) ?? "", pdf: validHttps(raw.pdf) ?? "",
      templates: parseTemplates(raw.templates), replies: parseTemplates(raw.replies),
      courses: parseCourses(raw.courses), testimonials: parseTestimonials(raw.testimonials),
      policy: parsePolicy(raw.policy),
      syncChecked: raw.syncChecked && typeof raw.syncChecked === "object" && !Array.isArray(raw.syncChecked) ? raw.syncChecked as Record<string, string> : {},
      lastActive: typeof raw.lastActive === "string" ? raw.lastActive : "",
    };
  } catch { return empty; }
};
const id = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const field = "min-h-11 w-full min-w-0 rounded-full bg-accent/50 px-4";
const btn = "min-h-11 shrink-0 rounded-full bg-accent/70 px-4 font-medium";
const primary = "min-h-11 shrink-0 rounded-full bg-primary px-5 font-semibold text-primary-foreground";

/** Batch-3 care centre: resume link, templates, course progress,
 *  inactive policy, inbox/testimonial queues, sync status, GSpace
 *  directory, performance checks. Device copy, honest labels. */
export function Care() {
  const [s, setS] = useState<CareState>(empty);
  const [msg, setMsg] = useState("");
  const [overleaf, setOverleaf] = useState(""); const [pdf, setPdf] = useState("");
  const [tplName, setTplName] = useState(""); const [tplBody, setTplBody] = useState("");
  const [replyName, setReplyName] = useState(""); const [replyBody, setReplyBody] = useState(""); const [who, setWho] = useState("");
  const [course, setCourse] = useState(""); const [done, setDone] = useState(""); const [total, setTotal] = useState("");
  const [tName, setTName] = useState(""); const [tQuote, setTQuote] = useState("");
  const [socialOn, setSocialOn] = useState(true);
  const [github, setGithub] = useState("");
  const [perf, setPerf] = useState<string[]>([]);
  const [awayDays, setAwayDays] = useState<number | null>(null);

  const persist = (next: CareState, note?: string) => {
    setS(next);
    try { localStorage.setItem(CARE_KEY, JSON.stringify(next)); if (note) setMsg(note); }
    catch { setMsg("Shown here, but this browser refused to save (storage full/blocked) — export below."); }
  };

  useEffect(() => {
    const loaded = load();
    const prev = Date.parse(loaded.lastActive);
    if (Number.isFinite(prev)) setAwayDays(Math.max(0, Math.floor((Date.now() - prev) / 86400000)));
    const next = { ...loaded, lastActive: new Date().toISOString() };
    setS(next); setOverleaf(next.overleaf); setPdf(next.pdf);
    try { localStorage.setItem(CARE_KEY, JSON.stringify(next)); } catch { /* read-only visit */ }
    setSocialOn(readPrefs().socialSync);
  }, []);

  const copy = async (text: string, note: string) => {
    try { await navigator.clipboard.writeText(text); setMsg(note); }
    catch { setMsg("Copy blocked by the browser — select the text manually."); }
  };
  const download = (name: string, text: string, type = "application/json") => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  const saveResume = () => {
    const o = overleaf.trim() ? validOverleaf(overleaf) : "";
    const p = pdf.trim() ? validHttps(pdf) : "";
    if (o === null) { setMsg("Resume source must be an https://overleaf.com/… link. Nothing saved."); return; }
    if (p === null) { setMsg("Published PDF must be an https:// link. Nothing saved."); return; }
    persist({ ...s, overleaf: o ?? "", pdf: p ?? "" }, "Resume links saved on this device.");
  };

  const saveTemplate = (kind: "templates" | "replies", name: string, body: string, clear: () => void) => {
    if (!name.trim() || !body.trim()) { setMsg("Give the template a name and some text first."); return; }
    persist({ ...s, [kind]: [{ id: id(), name: name.trim().slice(0, 120), body: body.slice(0, 20000) }, ...s[kind]] }, "Template saved — reuse it any time below.");
    clear();
  };

  const checkGithub = async () => {
    setGithub("Checking GitHub…");
    try {
      const res = await fetch(`https://api.github.com/users/${GITHUB_USER}`, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(String(res.status));
      const u = await res.json() as { public_repos?: number; updated_at?: string };
      setGithub(`GitHub reachable · ${u.public_repos ?? "?"} public repos · profile updated ${u.updated_at ? new Date(u.updated_at).toLocaleDateString() : "?"}`);
      persist({ ...s, syncChecked: { ...s.syncChecked, GitHub: new Date().toISOString() } });
    } catch { setGithub("GitHub check failed (offline or rate-limited) — status unknown, nothing changed."); }
  };

  const runPerf = async () => {
    const lines: string[] = [];
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav) {
      lines.push(`First byte ${Math.round(nav.responseStart)} ms (${perfGrade(nav.responseStart)})`);
      lines.push(`Page ready ${Math.round(nav.domContentLoadedEventEnd)} ms (${perfGrade(nav.domContentLoadedEventEnd)})`);
      if (nav.loadEventEnd) lines.push(`Fully loaded ${Math.round(nav.loadEventEnd)} ms (${perfGrade(nav.loadEventEnd)})`);
    }
    const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    const kb = Math.round(resources.reduce((n, r) => n + (r.transferSize || 0), 0) / 1024);
    lines.push(`${resources.length} files · ${kb} KB transferred this page`);
    const t0 = performance.now();
    try {
      const res = await fetch("/api/health", { cache: "no-store", signal: AbortSignal.timeout(8000) });
      const ms = Math.round(performance.now() - t0);
      lines.push(`Health check ${res.ok ? "ok" : `HTTP ${res.status}`} in ${ms} ms (${perfGrade(ms)})`);
    } catch { lines.push("Health check unreachable (offline?)"); }
    try {
      const est = await navigator.storage?.estimate();
      if (est?.usage != null) lines.push(`This app stores ${Math.round(est.usage / 1024)} KB on this device`);
    } catch { /* estimate unsupported */ }
    setPerf(lines);
  };

  const stage = awayDays === null ? null : inactiveStage(awayDays, s.policy);
  const templateList = (kind: "templates" | "replies", fill: boolean) => (
    <ul className="mt-3 divide-y divide-border border-y border-border">
      {s[kind].length === 0 && <li className="py-3 text-sm text-muted-foreground">None saved yet.</li>}
      {s[kind].map((t) => (
        <li key={t.id} className="flex min-h-12 flex-wrap items-center gap-2 py-2">
          <span className="min-w-0 flex-1 truncate font-medium">{t.name}</span>
          <button type="button" className={btn} onClick={() => void copy(fill ? fillTemplate(t.body, { name: who }) : t.body, `Copied “${t.name}”.`)}>Copy</button>
          {kind === "templates" && <button type="button" className={btn} onClick={() => download(`${t.name.replace(/[^\w-]+/g, "-").toLowerCase() || "case"}.md`, t.body, "text/markdown")}>Download .md</button>}
          <button type="button" className={btn} onClick={() => { if (kind === "templates") { setTplName(t.name); setTplBody(t.body); } else { setReplyName(t.name); setReplyBody(t.body); } setMsg(`Loaded “${t.name}” into the editor — edit and save as a new template.`); }}>Reuse</button>
          <button type="button" aria-label={`Remove ${t.name}`} className={btn} onClick={() => persist({ ...s, [kind]: s[kind].filter((x) => x.id !== t.id) })}>Remove</button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="grid gap-7">
      {msg && <p role="status" className="rounded-2xl bg-accent/70 px-4 py-2 text-sm">{msg}</p>}

      <section>
        <h2 className="font-semibold">Resume — LaTeX / Overleaf link</h2>
        <p className="mt-1 text-sm text-muted-foreground">Link admin only, no builder: edit in Overleaf, publish the PDF link here.</p>
        <div className="mt-3 grid gap-2">
          <input aria-label="Overleaf project link" placeholder="https://www.overleaf.com/project/…" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={overleaf} maxLength={2048} onChange={(e) => setOverleaf(e.target.value)} className={field} />
          <input aria-label="Published resume PDF link" placeholder="https://…/resume.pdf (published link)" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={pdf} maxLength={2048} onChange={(e) => setPdf(e.target.value)} className={field} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={saveResume}>Save links</button>
            {s.overleaf && <a className={`${btn} grid place-items-center`} href={s.overleaf} target="_blank" rel="noreferrer">Open in Overleaf ↗</a>}
            {s.pdf && <a className={`${btn} grid place-items-center`} href={s.pdf} target="_blank" rel="noreferrer">Open PDF ↗</a>}
            {s.pdf && <button type="button" className={btn} onClick={() => void copy(s.pdf, "Resume PDF link copied.")}>Copy PDF link</button>}
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-semibold">Case-study templates</h2>
        <p className="mt-1 text-sm text-muted-foreground">Save once, reuse for every project case. Copy or download as Markdown for InkForge / Portfolio.</p>
        <div className="mt-3 grid gap-2">
          <input aria-label="Template name" placeholder="Template name — e.g. Backend case" value={tplName} maxLength={120} onChange={(e) => setTplName(e.target.value)} className={field} />
          <textarea aria-label="Template text" placeholder="Template text…" value={tplBody} maxLength={20000} rows={6} onChange={(e) => setTplBody(e.target.value)} className="w-full min-w-0 rounded-3xl bg-accent/50 px-4 py-3" />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={() => saveTemplate("templates", tplName, tplBody, () => { setTplName(""); setTplBody(""); })}>Save template</button>
            <button type="button" className={btn} onClick={() => { setTplBody(CASE_STARTER); if (!tplName) setTplName("Case study"); }}>Start from skeleton</button>
          </div>
        </div>
        {templateList("templates", false)}
      </section>

      <section>
        <h2 className="font-semibold">Course progress{s.courses.length ? ` · ${overallPct(s.courses)}% overall` : ""}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your view on this device. Course content itself lives in <a className="underline" href={PORTFOLIO_ADMIN_URL} target="_blank" rel="noreferrer">Portfolio Courses ↗</a>.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_6rem_6rem_auto]">
          <input aria-label="Course title" placeholder="Course — e.g. Spring Boot" value={course} maxLength={160} onChange={(e) => setCourse(e.target.value)} className={field} />
          <input aria-label="Chapters done" placeholder="Done" inputMode="numeric" value={done} maxLength={5} onChange={(e) => setDone(e.target.value)} className={field} />
          <input aria-label="Chapters total" placeholder="Total" inputMode="numeric" value={total} maxLength={5} onChange={(e) => setTotal(e.target.value)} className={field} />
          <button type="button" className={primary} onClick={() => {
            const next = parseCourses([{ id: id(), title: course, done: Number(done), total: Number(total) }, ...s.courses]);
            if (next.length === s.courses.length) { setMsg("Add a course title and a total of at least 1 chapter."); return; }
            persist({ ...s, courses: next }, "Course progress saved."); setCourse(""); setDone(""); setTotal("");
          }}>Add</button>
        </div>
        <ul className="mt-3 grid gap-3">
          {s.courses.length === 0 && <li className="text-sm text-muted-foreground">No courses tracked yet.</li>}
          {s.courses.map((c) => (
            <li key={c.id}>
              <div className="flex items-center gap-2 text-sm"><span className="min-w-0 flex-1 truncate font-medium">{c.title}</span><span className="text-muted-foreground">{c.done}/{c.total} · {coursePct(c)}%</span>
                <button type="button" aria-label={`One more chapter of ${c.title}`} className={btn} onClick={() => persist({ ...s, courses: s.courses.map((x) => x.id === c.id ? { ...x, done: Math.min(x.total, x.done + 1) } : x) })}>+1</button>
                <button type="button" aria-label={`Remove ${c.title}`} className={btn} onClick={() => persist({ ...s, courses: s.courses.filter((x) => x.id !== c.id) })}>Remove</button>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-accent" role="progressbar" aria-valuenow={coursePct(c)} aria-valuemin={0} aria-valuemax={100} aria-label={`${c.title} progress`}><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${coursePct(c)}%` }} /></div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-semibold">Inactive accounts — warn / delete / export</h2>
        <p className="mt-1 text-sm text-muted-foreground">Opt-in only, off by default. Policy: warn at {s.policy.warnDays} days, delete at {s.policy.deleteDays}, data export kept {s.policy.exportDays} days. Enforcement runs server-side later — nothing is auto-deleted from here.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={s.policy.optIn} className={s.policy.optIn ? primary : btn} onClick={() => persist({ ...s, policy: { ...s.policy, optIn: !s.policy.optIn } }, s.policy.optIn ? "Inactive policy off — nobody is warned or deleted." : "Inactive policy on (opt-in): warn 15 · delete 30 · export 45.")}>
            {s.policy.optIn ? "Policy on" : "Policy off — tap to opt in"}
          </button>
          {(["warnDays", "deleteDays", "exportDays"] as const).map((k) => (
            <label key={k} className="flex items-center gap-1 text-sm text-muted-foreground">{k === "warnDays" ? "Warn" : k === "deleteDays" ? "Delete" : "Export"}
              <input aria-label={`${k} days`} inputMode="numeric" maxLength={4} value={s.policy[k]} onChange={(e) => persist({ ...s, policy: parsePolicy({ ...s.policy, [k]: Number(e.target.value) }) })} className="min-h-11 w-16 rounded-full bg-accent/50 px-3 text-center text-foreground" />d
            </label>
          ))}
          <button type="button" className={btn} onClick={() => download(`gcrew-care-export-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), policy: s.policy, resume: { overleaf: s.overleaf, pdf: s.pdf }, templates: s.templates, replies: s.replies, courses: s.courses, testimonials: s.testimonials }, null, 2))}>Export my data</button>
        </div>
        {awayDays !== null && <p className="mt-2 text-sm text-muted-foreground">This device: last visit {awayDays === 0 ? "today" : `${awayDays} day${awayDays === 1 ? "" : "s"} ago`} · stage: {stage === "off" ? "policy off" : stage}.</p>}
      </section>

      <section>
        <h2 className="font-semibold">Contact inbox + reply templates</h2>
        <p className="mt-1 text-sm text-muted-foreground">Messages arrive in <a className="underline" href={PORTFOLIO_ADMIN_URL} target="_blank" rel="noreferrer">Portfolio Messages ↗</a>. Keep ready replies here; {"{name}"} fills in on copy.</p>
        <div className="mt-3 grid gap-2">
          <input aria-label="Reply template name" placeholder="Reply name — e.g. Thanks, will reply soon" value={replyName} maxLength={120} onChange={(e) => setReplyName(e.target.value)} className={field} />
          <textarea aria-label="Reply template text" placeholder={"Hi {name}, thanks for writing…"} value={replyBody} maxLength={20000} rows={3} onChange={(e) => setReplyBody(e.target.value)} className="w-full min-w-0 rounded-3xl bg-accent/50 px-4 py-3" />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={() => saveTemplate("replies", replyName, replyBody, () => { setReplyName(""); setReplyBody(""); })}>Save reply</button>
            <input aria-label="Name to fill into replies" placeholder="Their name (fills {name})" value={who} maxLength={80} onChange={(e) => setWho(e.target.value)} className={`${field} w-auto flex-1`} />
          </div>
        </div>
        {templateList("replies", true)}
      </section>

      <section>
        <h2 className="font-semibold">Testimonials — approval queue</h2>
        <p className="mt-1 text-sm text-muted-foreground">Approve here, then export approved ones into Portfolio. Nothing publishes by itself.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
          <input aria-label="Testimonial name" placeholder="Name" value={tName} maxLength={120} onChange={(e) => setTName(e.target.value)} className={field} />
          <input aria-label="Testimonial quote" placeholder="What they said…" value={tQuote} maxLength={1000} onChange={(e) => setTQuote(e.target.value)} className={field} />
          <button type="button" className={primary} onClick={() => {
            if (!tName.trim() || !tQuote.trim()) { setMsg("Add a name and the quote first."); return; }
            persist({ ...s, testimonials: [{ id: id(), name: tName.trim(), quote: tQuote.trim(), state: "pending" }, ...s.testimonials] }, "Added as pending — approve it below.");
            setTName(""); setTQuote("");
          }}>Add</button>
        </div>
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {s.testimonials.length === 0 && <li className="py-3 text-sm text-muted-foreground">Queue is empty.</li>}
          {s.testimonials.map((t) => (
            <li key={t.id} className="flex min-h-12 flex-wrap items-center gap-2 py-2">
              <span className="min-w-0 flex-1"><span className="font-medium">{t.name}</span> <span className="text-sm text-muted-foreground">“{t.quote}”</span></span>
              <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold capitalize">{t.state}</span>
              {t.state !== "approved" && <button type="button" className={btn} onClick={() => persist({ ...s, testimonials: s.testimonials.map((x) => x.id === t.id ? { ...x, state: "approved" } : x) })}>Approve</button>}
              {t.state !== "rejected" && <button type="button" className={btn} onClick={() => persist({ ...s, testimonials: s.testimonials.map((x) => x.id === t.id ? { ...x, state: "rejected" } : x) })}>Reject</button>}
              <button type="button" aria-label={`Remove testimonial from ${t.name}`} className={btn} onClick={() => persist({ ...s, testimonials: s.testimonials.filter((x) => x.id !== t.id) })}>Remove</button>
            </li>
          ))}
        </ul>
        {s.testimonials.some((t) => t.state === "approved") && (
          <button type="button" className={`${btn} mt-3`} onClick={() => download(`testimonials-approved-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(s.testimonials.filter((t) => t.state === "approved").map(({ name, quote }) => ({ name, quote })), null, 2))}>Export approved ({s.testimonials.filter((t) => t.state === "approved").length})</button>
        )}
      </section>

      <section>
        <h2 className="font-semibold">GitHub / social auto-sync status</h2>
        <p className="mt-1 text-sm text-muted-foreground">Social sync is {socialOn ? "on" : "paused in Settings"} — new posts flow to Portfolio after crew approval. GitHub checks live; others show your last manual check.</p>
        <ul className="mt-2 divide-y divide-border border-y border-border">
          {SYNC_SOURCES.map((name) => (
            <li key={name} className="flex min-h-12 flex-wrap items-center gap-2 py-2">
              <span className="min-w-0 flex-1 font-medium">{name}</span>
              <span className="text-sm text-muted-foreground">{name === "GitHub" ? (github || "not checked yet") : socialOn ? "sync on" : "paused"}{s.syncChecked[name] ? ` · checked ${new Date(s.syncChecked[name]).toLocaleDateString()}` : ""}</span>
              {name === "GitHub"
                ? <button type="button" className={btn} onClick={() => void checkGithub()}>Check now</button>
                : <button type="button" className={btn} onClick={() => persist({ ...s, syncChecked: { ...s.syncChecked, [name]: new Date().toISOString() } }, `${name} marked checked today.`)}>Mark checked</button>}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-semibold">GSpace directory</h2>
        <ul className="mt-2 divide-y divide-border border-y border-border">
          {GSPACE_DIRECTORY.map((a) => (
            <li key={a.name}><a href={a.href} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-between gap-3 py-2 font-medium hover:underline"><span className="min-w-0">{a.name} <span className="text-sm font-normal text-muted-foreground">— {a.note}</span></span><span aria-hidden className="shrink-0">↗</span></a></li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-semibold">Performance checks</h2>
        <p className="mt-1 text-sm text-muted-foreground">Real timings from this device and page — nothing uploaded.</p>
        <button type="button" className={`${primary} mt-3`} onClick={() => void runPerf()}>Run checks</button>
        {perf.length > 0 && <ul className="mt-3 grid gap-1 text-sm">{perf.map((l) => <li key={l} className="rounded-full bg-accent/50 px-4 py-2">{l}</li>)}</ul>}
      </section>
    </div>
  );
}
