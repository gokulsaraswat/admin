"use client";
import { useEffect, useState } from "react";
import { SSO_APPS } from "@/lib/sso";
import { applyPrefs, parsePrefs, readPrefs, subscribePrefs } from "@/lib/prefs";
type Kind = "resume" | "certificate" | "demo";
interface Item { id: string; kind: Kind; title: string; url: string; note: string }
const KEY = "gcrew-vault";
const cleanItems = (v: unknown): Item[] => { if (!Array.isArray(v)) return []; const seen = new Set<string>(); return v.filter((i): i is Item => Boolean(i) && typeof i.title === "string" && i.title.trim() !== "" && ["resume", "certificate", "demo"].includes(i.kind)).map((i, n) => { let id = String(i.id || i.title); if (seen.has(id)) id = `${id}-${n}`; seen.add(id); const url = typeof i.url === "string" ? i.url.trim().slice(0, 2048) : ""; return { kind: i.kind, title: i.title.trim().slice(0, 200), id, url: /^https:\/\/\S+$/.test(url) ? url : "", note: typeof i.note === "string" ? i.note.slice(0, 1000) : "" }; }); };
const load = (): Item[] => { try { return cleanItems(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { return []; } };
/** All data one place (device copy): resume/certificates/demos, manual
 *  backup export/import, blog + social + GSpace sync hand-offs, SSO apps.
 *  Cloud copy lands with Supabase migrations; nothing here is lost. */
export function Vault() {
  const [items, setItems] = useState<Item[]>([]);
  const [kind, setKind] = useState<Kind>("resume");
  const [progress, setProgress] = useState(0);
  const [title, setTitle] = useState(""); const [url, setUrl] = useState(""); const [msg, setMsg] = useState("");
  const [socialSync, setSocialSync] = useState(true);
  const [pendingRestore, setPendingRestore] = useState<{ data: { vault?: unknown; prefs?: unknown; progress?: unknown; exportedAt?: unknown }; label: string } | null>(null);
  useEffect(() => { setSocialSync(readPrefs().socialSync); return subscribePrefs((p) => setSocialSync(p.socialSync)); }, []);
  useEffect(() => { setItems(load()); try { setProgress(Math.min(100, Math.max(0, Math.round(Number(localStorage.getItem("gcrew-progress") || 0) || 0)))); } catch {} }, []);
  // Another tab's vault/progress edits must not be silently overwritten by
  // this tab's next add/remove (stale items state) — follow storage live.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) setItems(load());
      if (e.key === "gcrew-progress" || e.key === null) { try { setProgress(Math.min(100, Math.max(0, Math.round(Number(localStorage.getItem("gcrew-progress") || 0) || 0)))); } catch {} }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const save = (next: Item[]): boolean => { setItems(next); try { localStorage.setItem(KEY, JSON.stringify(next)); return true; } catch { return false; } };
  const add = () => {
    if (!title.trim()) { setMsg("Give it a title first."); return; }
    // Pasted links often carry a leading space: judge the trimmed link.
    if (url.trim() && !/^https:\/\/\S+$/.test(url.trim())) { setMsg("Link must start with https:// and contain no spaces."); return; }
    const ok = save([{ id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, kind, title: title.trim().slice(0, 200), url: url.trim().slice(0, 2048), note: "" }, ...items]);
    setTitle(""); setUrl(""); setMsg(ok ? "Saved on this device. Export a backup below." : "Shown here, but this browser refused to save it (storage full/blocked) — export a backup now.");
  };
  const backup = () => {
    const data = { progress, exportedAt: new Date().toISOString(), vault: items, prefs: (() => { try { return JSON.parse(localStorage.getItem("admin-prefs") || "{}"); } catch { return {}; } })() };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = `gcrew-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    // Revoking in the same tick can cancel the download before it starts.
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  // Backup/rollback design: loading a file only PREVIEWS it (date +
  // contents); nothing is overwritten until Restore is tapped.
  const previewRestore = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      const hasVault = Array.isArray(data?.vault);
      const hasPrefs = Boolean(data?.prefs && typeof data.prefs === "object" && !Array.isArray(data.prefs));
      const hasProgress = typeof data?.progress === "number" && Number.isFinite(data.progress);
      if (!hasVault && !hasPrefs && !hasProgress) { setMsg("That file is not a G Crew backup."); return; }
      const when = typeof data?.exportedAt === "string" && !Number.isNaN(Date.parse(data.exportedAt)) ? new Date(data.exportedAt).toLocaleString() : "unknown date";
      setPendingRestore({ data, label: `Backup from ${when}: ${hasVault ? `${cleanItems(data.vault).length} vault items` : "no vault"}${hasPrefs ? ", settings" : ""}${hasProgress ? `, progress ${Math.round(Number(data.progress))}%` : ""}. Restore replaces the copies on this device.` });
      setMsg("");
    } catch { setMsg("That file is not a G Crew backup."); }
  };
  const restore = () => {
    if (!pendingRestore) return;
    const data = pendingRestore.data;
    setPendingRestore(null);
    try {
      const hasVault = Array.isArray(data?.vault);
      const hasPrefs = Boolean(data?.prefs && typeof data.prefs === "object" && !Array.isArray(data.prefs));
      const hasProgress = typeof data?.progress === "number" && Number.isFinite(data.progress);
      const vaultOk = hasVault ? save(cleanItems(data.vault)) : true;
      if (hasPrefs) { const restored = parsePrefs(data.prefs); if (restored.notifications && (!("Notification" in window) || Notification.permission !== "granted")) restored.notifications = false; applyPrefs(restored); }
      if (hasProgress) { const v = Math.min(100, Math.max(0, Math.round(Number(data.progress)))); setProgress(v); try { localStorage.setItem("gcrew-progress", String(v)); } catch {} }
      setMsg(vaultOk ? "Backup restored." : "Backup read, but this browser refused to save the vault (storage full/blocked).");
    } catch { setMsg("That file is not a G Crew backup."); }
  };
  const visible = items.filter((i) => i.kind === kind);
  return (
    <div className="grid gap-6">
      <section>
        <h2 className="font-semibold">Resume · Certificates · Demos</h2>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(["resume","certificate","demo"] as Kind[]).map((k) => (
            <button key={k} type="button" aria-pressed={kind===k} onClick={() => setKind(k)} className={`min-h-11 shrink-0 whitespace-nowrap rounded-full px-4 font-medium capitalize ${kind===k ? "bg-primary text-primary-foreground" : "bg-accent/70"}`}>{k}{items.some((i)=>i.kind===k) ? ` · ${items.filter((i)=>i.kind===k).length}` : ""}</button>
          ))}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input aria-label="Title" placeholder="Title — e.g. Resume 2027" enterKeyHint="next" value={title} maxLength={200} onChange={(e)=>setTitle(e.target.value)} onKeyDown={(e)=>{if(e.key==="Enter" && !e.nativeEvent.isComposing)add();}} className="min-h-11 w-full min-w-0 rounded-full bg-accent/50 px-4" />
          <input aria-label="Link" placeholder="https:// link (Drive, demo…)" value={url} inputMode="url" enterKeyHint="done" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e)=>setUrl(e.target.value)} onKeyDown={(e)=>{if(e.key==="Enter" && !e.nativeEvent.isComposing)add();}} className="min-h-11 w-full min-w-0 rounded-full bg-accent/50 px-4" />
          <button type="button" onClick={add} className="min-h-11 rounded-full bg-primary px-5 font-semibold text-primary-foreground">Add</button>
        </div>
        {msg && <p role="status" className="mt-2 text-sm text-muted-foreground">{msg}</p>}
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {visible.length === 0 && <li className="py-4 text-sm text-muted-foreground">No {kind}s yet — add one above.</li>}
          {visible.map((i) => (
            <li key={i.id} className="flex min-h-12 items-center gap-3 py-2">
              <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold capitalize">{i.kind}</span>
              {i.url ? <a href={i.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium hover:underline">{i.title} ↗</a> : <span className="min-w-0 flex-1 truncate font-medium">{i.title}</span>}
              <button type="button" aria-label={`Remove ${i.title}`} onClick={() => { if (!save(items.filter((x)=>x.id!==i.id))) setMsg("Removed here, but this browser refused to save the change (storage full/blocked)."); }} className="min-h-11 shrink-0 rounded-full px-3 text-muted-foreground hover:text-foreground">Remove</button>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="font-semibold">Progress saved</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your learning / build progress, saved on this device and included in backups. Visitors keep progress too — sign-in syncs it later.</p>
        <div className="mt-3 flex items-center gap-3">
          <input aria-label="Progress percent" type="range" min={0} max={100} value={progress} onChange={(e)=>{const v=Number(e.target.value); setProgress(v); try{localStorage.setItem("gcrew-progress",String(v));}catch{}}} className="min-h-11 min-w-0 flex-1 accent-[var(--primary)]" />
          <span className="w-14 text-right font-bold">{progress}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-accent"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{width:`${progress}%`}} /></div>
      </section>
      <section>
        <h2 className="font-semibold">Manual backup</h2>
        <p className="mt-1 text-sm text-muted-foreground">One file with your vault + settings. Keep it anywhere safe.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={backup} className="min-h-11 rounded-full bg-primary px-5 font-semibold text-primary-foreground">Export backup</button>
          <label className="grid min-h-11 cursor-pointer place-items-center rounded-full bg-accent/70 px-5 font-medium focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--ring)]">Import backup
            <input type="file" accept="application/json" className="sr-only" onChange={(e)=>{const f=e.target.files?.[0]; e.target.value=""; if(f) void previewRestore(f);}} />
          </label>
        </div>
        {pendingRestore && (
          <div role="status" className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-accent/70 px-4 py-2 text-sm">
            <span className="min-w-0 flex-1">{pendingRestore.label}</span>
            <button type="button" onClick={restore} className="min-h-11 rounded-full bg-primary px-4 font-semibold text-primary-foreground">Restore</button>
            <button type="button" onClick={() => setPendingRestore(null)} className="min-h-11 rounded-full px-3 font-medium">Cancel</button>
          </div>
        )}
      </section>
      <section>
        <h2 className="font-semibold">Print & shortcuts</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => window.print()} className="min-h-11 rounded-full bg-accent/70 px-5 font-medium">Print / PDF</button>
        </div>
        <ul className="mt-3 grid gap-1 text-sm text-muted-foreground">
          <li><kbd>/</kbd> search apps · <kbd>1–9</kbd> open app · <kbd>Ctrl/⌘ K</kbd> quick jump · <kbd>Esc</kbd> clear / close</li>
          <li>Hold a tile 2.5s (touch) or hover 2s (mouse) for the crazy party — scrolling never triggers it.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-semibold">Sync everywhere</h2>
        <ul className="mt-2 divide-y divide-border border-y border-border">
          {[["GSpace — notes & clipboard sync","https://g-space-mauve.vercel.app/"],["Blog — write in InkForge, publish to Portfolio","https://gokulsaraswat.github.io/Markdown-studio/"],[socialSync ? "Social — LinkedIn / YouTube / X to Portfolio" : "Social sync paused in Settings — LinkedIn / YouTube / X","https://bestportofolio.vercel.app/admin"],...SSO_APPS.map((a)=>[`${a.name} — same ONE login`,a.url] as [string,string])].map(([label,href]) => (
            <li key={label}><a href={href} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-between gap-3 py-2 font-medium hover:underline"><span className="min-w-0 [overflow-wrap:anywhere]">{label}</span><span aria-hidden className="shrink-0">↗</span></a></li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-muted-foreground">Sign in once here; every app uses the same account. SEO/AEO polish is queued after sync.</p>
      </section>
    </div>
  );
}
