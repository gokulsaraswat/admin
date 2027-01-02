"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { matchesSearch } from "@/lib/overview";
import { applyPrefs, DEFAULT_PREFS, parsePrefs, readPrefs, subscribePrefs, type Prefs } from "@/lib/prefs";

const row = "grid gap-2 px-1 py-3 [&>*]:min-w-0 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:px-2";
const chip =
  "min-h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground aria-checked:bg-primary aria-checked:text-primary-foreground lg:min-h-10";
const swatch =
  "grid size-11 shrink-0 place-items-center rounded-full text-base transition-transform duration-150 aria-checked:ring-2 aria-checked:ring-ring aria-checked:ring-offset-2 aria-checked:ring-offset-background lg:size-10";

/** Arrow/Home/End move + select within a radiogroup; Tab lands on the checked radio only. */
function radioKeyDown<T extends string>(
  event: KeyboardEvent<HTMLButtonElement>,
  options: readonly { value: T }[],
  value: T,
  onChange: (value: T) => void,
) {
  // From the focused button, not the value: holding an arrow key repeats
  // keydown before React re-renders with the new value, so value-based
  // indexing kept selecting the same next option instead of advancing.
  const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
  const focused = buttons ? [...buttons].indexOf(event.currentTarget) : -1;
  const index = focused >= 0 ? focused : options.findIndex((o) => o.value === value);
  let next = -1;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % options.length;
  else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + options.length) % options.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = options.length - 1;
  if (next < 0) return;
  event.preventDefault();
  onChange(options[next].value);
  const group = event.currentTarget.parentElement;
  requestAnimationFrame(() => group?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus());
}

function Chips<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <span role="radiogroup" aria-label={label} className="flex min-w-0 max-w-full gap-1 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          tabIndex={value === option.value ? 0 : -1}
          className={chip}
          onKeyDown={(e) => radioKeyDown(e, options, value, onChange)}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </span>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative h-11 w-[4.25rem] shrink-0 rounded-full bg-muted transition-colors duration-150 aria-checked:bg-primary lg:h-10"
    >
      <span
        aria-hidden
        className={`absolute top-1/2 size-7 -translate-y-1/2 rounded-full bg-background shadow transition-all duration-150 ${checked ? "left-[calc(100%-2rem)]" : "left-1"}`}
      />
      <span aria-hidden className={`absolute inset-y-0 flex items-center text-[11px] font-semibold ${checked ? "left-3 text-primary-foreground" : "right-3 text-muted-foreground"}`}>
        {checked ? "On" : "Off"}
      </span>
    </button>
  );
}

const rowIcons: Record<string, string> = {
  theme: "M12 3a9 9 0 1 0 9 9c0-.5-.4-.9-.9-.9H17a3 3 0 0 1-3-3V5.9c0-.5-.4-.9-.9-.9H12Z",
  accent: "M12 21a9 9 0 1 1 9-9c0 2-1.6 3-3.5 3H14a2.5 2.5 0 0 0-2 4c.3.5.2 2-0 2Z",
  contrast: "M12 21a9 9 0 1 1 0-18v18Z",
  density: "M4 6h16M4 12h16M4 18h16",
  text: "M5 20 12 4l7 16M7.5 14h9",
  layout: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  eye: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  motion: "M4 12h4l2-6 4 12 2-6h4",
  glass: "M5 3h14l-1.5 18h-11L5 3Zm1 6h12",
  install: "M12 3v12m0 0 4-4m-4 4-4-4M4 19h16",
  jump: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  tab: "M14 4h6v6M20 4 11 13M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3",
  live: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-3-9h6m-3-3v6",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3.5 2",
  transfer: "M7 4v13m0 0-4-4m4 4 4-4M17 20V7m0 0 4 4m-4-4-4 4",
  reset: "M4 10a8 8 0 1 1 2 6M4 4v6h6",
};

function Title({ icon, children }: { icon: string; children: string }) {
  return (
    <span className="flex items-center gap-2.5 font-medium">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/70 text-primary">
        <svg viewBox="0 0 24 24" className="size-[1.125rem]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d={rowIcons[icon]} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {children}
    </span>
  );
}

const accents: readonly { value: Prefs["accent"]; label: string; dot: string }[] = [
  { value: "green", label: "Soft green", dot: "#88d6af" },
  { value: "teal", label: "Teal", dot: "#7fd8c8" },
  { value: "amber", label: "Amber", dot: "#e8c476" },
  { value: "violet", label: "Violet", dot: "#c4aef2" },
  { value: "rose", label: "Rose", dot: "#f2a7bb" },
  { value: "sky", label: "Sky", dot: "#8ecdf0" },
  { value: "lime", label: "Lime", dot: "#c6e88a" },
  { value: "orange", label: "Orange", dot: "#f5b97f" },
  { value: "pink", label: "Pink", dot: "#f0a6d8" },
  { value: "cyan", label: "Cyan", dot: "#7fe3e0" },
  { value: "indigo", label: "Indigo", dot: "#a5b4fc" },
  { value: "slate", label: "Slate", dot: "#b8c4ce" },
];

export function SettingsForm() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [query, setQuery] = useState("");
  const [importText, setImportText] = useState("");
  const [transferMsg, setTransferMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  // Mirror of the latest prefs: the async notifications flow resolves
  // after the permission prompt, and spreading the prefs captured at tap
  // time silently reverted any setting changed while the prompt was up.
  const prefsRef = useRef(prefs);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => { prefsRef.current = prefs; }, [prefs]);
  useEffect(() => {
    const initial = readPrefs();
    prefsRef.current = initial;
    setPrefs(initial);
    return subscribePrefs((next) => { prefsRef.current = next; setPrefs(next); });
  }, []);
  // An armed reset left open must not fire on a stray tap minutes later.
  useEffect(() => {
    if (!confirmingReset) return;
    const timer = setTimeout(() => setConfirmingReset(false), 5000);
    return () => clearTimeout(timer);
  }, [confirmingReset]);

  const update = (patch: Partial<Prefs>) => {
    const next = { ...prefsRef.current, ...patch };
    prefsRef.current = next;
    setPrefs(next);
    applyPrefs(next);
  };

  // Notifications is a real switch, not stored-only: turning it on asks the
  // browser (this tap is the user gesture); denied/unsupported reverts to
  // off with the reason, granted confirms with one notification. Default off.
  const updateToggle = async (key: string, checked: boolean) => {
    if (key === "analytics" && !checked) { try { localStorage.removeItem("gcrew-open-counts"); } catch {} }
    if (key !== "notifications" || !checked) { update({ [key]: checked } as Partial<Prefs>); return; }
    if (!("Notification" in window)) { setNoticeMsg("Notifications are not supported in this browser — staying off."); return; }
    let permission = Notification.permission;
    try { if (permission === "default") permission = await Notification.requestPermission(); } catch { permission = "denied"; }
    if (permission !== "granted") { setNoticeMsg("Notifications are blocked for G Crew in this browser — staying off. Allow them in site settings, then turn this on."); return; }
    setNoticeMsg(null);
    update({ notifications: true });
    try {
      const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
      if (reg) await reg.showNotification("G Crew notifications on", { body: "Only important crew updates, nothing chatty.", tag: "gcrew-notifications-on", data: { url: "/" } });
      else new Notification("G Crew notifications on", { body: "Only important crew updates, nothing chatty." });
    } catch { /* permission granted is the state that matters */ }
  };

  const show = (keywords: string) => matchesSearch(query, keywords);
  const rowClass = (keywords: string) => (show(keywords) ? row : `${row} hidden`);

  const toggles: readonly { key: "hideNotReady" | "reduceMotion" | "glass" | "hideInstall" | "hideQuickJump" | "quickJumpNewTab" | "hideDescriptions" | "hideLiveStatus" | "hideContinue" | "hideStatusSummary" | "slashSearch" | "numberKeys" | "hideOverviewFilters" | "ambientGlow" | "notifications" | "socialSync" | "analytics"; title: string; hint: string; icon: string }[] = [
    { key: "hideNotReady", title: "Hide apps without a crew area here", hint: "Only apps with a crew area show, everywhere.", icon: "eye" },
    { key: "hideDescriptions", title: "Hide descriptions", hint: "Icon-first: subtitles and hints disappear, titles stay.", icon: "text" },
    { key: "hideLiveStatus", title: "Hide live status dots", hint: "No reachable/unreachable dots on the overview.", icon: "live" },
    { key: "hideStatusSummary", title: "Hide status summary", hint: "No reachable-count strip or copy-report button on the overview.", icon: "live" },
    { key: "slashSearch", title: "Press / to search apps", hint: "On the overview, / jumps into app search (never while typing).", icon: "jump" },
    { key: "numberKeys", title: "Number keys 1–9 open apps", hint: "On the overview, 1–9 open that app in the visible order (never while typing).", icon: "jump" },
    { key: "hideOverviewFilters", title: "Hide overview filter chips", hint: "No All / Crew-ready / Live / Pinned row on the overview.", icon: "eye" },
    { key: "ambientGlow", title: "Ambient glow", hint: "Drifting soft-green light behind G Crew; off = flat calm surface.", icon: "glass" },
    { key: "notifications", title: "Notifications", hint: "Off by default. On = only important crew updates, nothing chatty.", icon: "live" },
    { key: "socialSync", title: "Social sync", hint: "New LinkedIn/YouTube/X posts flow to the portfolio (crew-approved).", icon: "live" },
    { key: "analytics", title: "Analytics", hint: "Anonymous counts on this device only — what is opened, never who. Off clears the counts.", icon: "live" },
    { key: "hideContinue", title: "Hide Continue row", hint: "No recent-jump shortcuts on the overview.", icon: "clock" },
    { key: "reduceMotion", title: "Reduce motion", hint: "Calm transitions everywhere in G Crew.", icon: "motion" },
    { key: "glass", title: "Glass navigation", hint: "Blurred nav/overlays; off = solid surfaces.", icon: "glass" },
    { key: "hideInstall", title: "Hide install prompt", hint: "Never show the Install G Crew pill on this device.", icon: "install" },
    { key: "hideQuickJump", title: "Hide quick jump", hint: "No Ctrl/Cmd+K palette or search buttons on this device.", icon: "jump" },
    { key: "quickJumpNewTab", title: "Quick jump opens live sites in a new tab", hint: "Off = live-site jumps replace this tab instead.", icon: "tab" },
  ];

  const anyVisible =
    ["theme light dark system", "accent colour color green teal amber violet rose sky lime orange pink cyan indigo slate", "contrast high", "density compact spacing", "text size font", "language hindi tamil telugu indian detect ip", "font font cursor transition error offline", "cursor font cursor transition error offline", "transitions font cursor transition error offline", "error / offline screen font cursor transition error offline", "overview layout grid list apps", "overview sort order az ready apps", "export import copy paste transfer backup settings", "reset defaults", ...toggles.map((t) => `${t.title} ${t.hint}`)].some(show);

  return (
    <div className="mt-4">
      <div data-settings-search className="sticky top-[calc(max(3.75rem,3.25rem+env(safe-area-inset-top)))] z-[5] -mx-1 flex items-center gap-1 border-b border-border bg-background/85 px-1 pb-1 backdrop-blur-md md:top-0">
        <span className="grid size-11 shrink-0 place-items-center text-muted-foreground">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm10 17-4.35-4.35" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query) {
              event.preventDefault();
              setQuery("");
            }
          }}
          placeholder="Search settings…"
          maxLength={60}
          aria-label="Search settings"
          className="min-h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button type="button" aria-label="Clear settings search" className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground" onClick={() => { setQuery(""); searchRef.current?.focus(); }}>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>
      {!anyVisible && (
        <div className="border-b border-border py-6 text-center">
          <p className="font-medium [overflow-wrap:anywhere]">No settings match “{query}”</p>
          <button type="button" className="mt-2 min-h-11 rounded-full bg-accent/70 px-5 text-sm font-medium hover:bg-accent" onClick={() => { setQuery(""); searchRef.current?.focus(); }}>
            Clear search
          </button>
        </div>
      )}
      <div className="divide-y divide-border border-b border-border">
      <div className={rowClass("theme light dark system")}>
        <span>
          <Title icon="theme">Theme</Title>
          <span data-description className="mt-1 block text-sm text-muted-foreground">Light, dark, or follow this device.</span>
        </span>
        <Chips
          label="Theme"
          value={prefs.theme}
          options={[
            { value: "system", label: "System" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
          onChange={(theme) => update({ theme })}
        />
      </div>
      <div className={rowClass("accent colour color green teal amber violet rose sky lime orange pink cyan indigo slate")}>
        <span>
          <Title icon="accent">Accent</Title>
          <span data-description className="mt-1 block text-sm text-muted-foreground">Colour of buttons, links and highlights.</span>
        </span>
        <span role="radiogroup" aria-label="Accent" className="flex min-w-0 max-w-full gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {accents.map((accent) => (
            <button
              key={accent.value}
              type="button"
              role="radio"
              aria-checked={prefs.accent === accent.value}
              tabIndex={prefs.accent === accent.value ? 0 : -1}
              onKeyDown={(e) => radioKeyDown(e, accents, prefs.accent, (accent) => update({ accent }))}
              aria-label={accent.label}
              title={accent.label}
              className={swatch}
              onClick={() => update({ accent: accent.value })}
            >
              <span aria-hidden data-accent-dot className="size-6 rounded-full" style={{ background: accent.dot }} />
            </button>
          ))}
        </span>
      </div>
      <div className={rowClass("language hindi tamil telugu indian detect ip")}>
        <span><Title icon="text">Language</Title><span data-description className="mt-1 block text-sm text-muted-foreground">Auto detects from your browser / country. Indian + major world languages.</span></span>
        <select aria-label="Language" value={prefs.language} onChange={(e) => update({ language: e.target.value })} className="min-h-11 w-full min-w-0 max-w-full rounded-full bg-accent/70 px-4 font-medium sm:w-auto">
          {[["auto","Auto (detect)"],["en","English"],["hi","हिन्दी Hindi"],["bn","বাংলা Bengali"],["ta","தமிழ் Tamil"],["te","తెలుగు Telugu"],["mr","मराठी Marathi"],["gu","ગુજરાતી Gujarati"],["kn","ಕನ್ನಡ Kannada"],["ml","മലയാളം Malayalam"],["pa","ਪੰਜਾਬੀ Punjabi"],["ur","اردو Urdu"],["or","ଓଡ଼ିଆ Odia"],["as","অসমীয়া Assamese"],["es","Español"],["fr","Français"],["de","Deutsch"],["pt","Português"],["ja","日本語"],["zh","中文"],["ar","العربية"],["ru","Русский"]].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className={rowClass("font font cursor transition error offline")}>
        <span><Title icon="motion">Font</Title><span data-description className="mt-1 block text-sm text-muted-foreground">How text feels everywhere.</span></span>
        <Chips label="Font" value={prefs.fontFamily} options={[{ value: "system", label: "System" },{ value: "rounded", label: "Rounded" },{ value: "serif", label: "Serif" },{ value: "mono", label: "Mono" }]} onChange={(fontFamily) => update({ fontFamily })} />
      </div>
      <div className={rowClass("cursor font cursor transition error offline")}>
        <span><Title icon="motion">Cursor</Title><span data-description className="mt-1 block text-sm text-muted-foreground">Mouse pointer style (laptop).</span></span>
        <Chips label="Cursor" value={prefs.cursorStyle} options={[{ value: "auto", label: "Auto" },{ value: "pointer", label: "Pointer" },{ value: "grab", label: "Grab" }]} onChange={(cursorStyle) => update({ cursorStyle })} />
      </div>
      <div className={rowClass("transitions font cursor transition error offline")}>
        <span><Title icon="motion">Transitions</Title><span data-description className="mt-1 block text-sm text-muted-foreground">Page and button motion feel.</span></span>
        <Chips label="Transitions" value={prefs.transitionStyle} options={[{ value: "spring", label: "Spring" },{ value: "smooth", label: "Smooth" },{ value: "fade", label: "Fade" },{ value: "none", label: "None" }]} onChange={(transitionStyle) => update({ transitionStyle })} />
      </div>
      <div className={rowClass("error / offline screen font cursor transition error offline")}>
        <span><Title icon="motion">Error / offline screen</Title><span data-description className="mt-1 block text-sm text-muted-foreground">Crazy full-screen party, or calm.</span></span>
        <Chips label="Error / offline screen" value={prefs.errorStyle} options={[{ value: "crazy", label: "Crazy" },{ value: "calm", label: "Calm" }]} onChange={(errorStyle) => update({ errorStyle })} />
      </div>
      <div className={rowClass("contrast high")}>
        <span>
          <Title icon="contrast">Contrast</Title>
          <span data-description className="mt-1 block text-sm text-muted-foreground">High = pure black/white, strongest text.</span>
        </span>
        <Chips
          label="Contrast"
          value={prefs.contrast}
          options={[
            { value: "normal", label: "Normal" },
            { value: "high", label: "High" },
          ]}
          onChange={(contrast) => update({ contrast })}
        />
      </div>
      <div className={rowClass("density compact spacing")}>
        <span>
          <Title icon="density">Density</Title>
          <span data-description className="mt-1 block text-sm text-muted-foreground">Spacing in lists and navigation.</span>
        </span>
        <Chips
          label="Density"
          value={prefs.density}
          options={[
            { value: "comfortable", label: "Comfortable" },
            { value: "compact", label: "Compact" },
          ]}
          onChange={(density) => update({ density })}
        />
      </div>
      <div className={rowClass("text size font")}>
        <span>
          <Title icon="text">Text size</Title>
          <span data-description className="mt-1 block text-sm text-muted-foreground">Larger text everywhere in G Crew.</span>
        </span>
        <Chips
          label="Text size"
          value={prefs.textSize}
          options={[
            { value: "small", label: "Small" },
            { value: "normal", label: "Normal" },
            { value: "large", label: "Large" },
          ]}
          onChange={(textSize) => update({ textSize })}
        />
      </div>
      <div className={rowClass("overview layout grid list apps")}>
        <span>
          <Title icon="layout">Overview layout</Title>
          <span data-description className="mt-1 block text-sm text-muted-foreground">Apps as a list, or an icon-first grid.</span>
        </span>
        <Chips
          label="Overview layout"
          value={prefs.overviewLayout}
          options={[
            { value: "list", label: "List" },
            { value: "grid", label: "Grid" },
          ]}
          onChange={(overviewLayout) => update({ overviewLayout })}
        />
      </div>
      <div className={rowClass("overview sort order az ready apps")}>
        <span>
          <Title icon="density">Overview order</Title>
          <span data-description className="mt-1 block text-sm text-muted-foreground">Pinned apps always stay on top; the rest follow this order.</span>
        </span>
        <Chips
          label="Overview order"
          value={prefs.overviewSort}
          options={[
            { value: "default", label: "Default" },
            { value: "az", label: "A–Z" },
            { value: "ready", label: "Crew-ready first" },
          ]}
          onChange={(overviewSort) => update({ overviewSort })}
        />
      </div>
      {toggles.map((toggle) => (
        <div key={toggle.key} className={rowClass(`${toggle.title} ${toggle.hint}`)}>
          <span>
            <Title icon={toggle.icon}>{toggle.title}</Title>
            <span data-description className="mt-1 block text-sm text-muted-foreground">{toggle.hint}</span>
          </span>
          <Switch label={toggle.title} checked={prefs[toggle.key]} onChange={(checked) => void updateToggle(toggle.key, checked)} />
        </div>
      ))}
      {noticeMsg && <p role="status" className="px-1 py-3 text-sm font-medium text-destructive">{noticeMsg}</p>}
      <div className={rowClass("export import copy paste transfer backup settings")}>
        <span className="min-w-0">
          <Title icon="transfer">Export / import settings</Title>
          <span data-description className="mt-1 block text-sm text-muted-foreground">Copy these settings to another device, or paste settings here to apply them.</span>
          {transferMsg && (
            <span role="status" className="mt-1 block text-sm font-medium text-primary">
              {transferMsg}
            </span>
          )}
        </span>
        <span className="grid w-full max-w-sm gap-2 sm:w-[min(24rem,55%)] sm:shrink-0">
          <button
            type="button"
            className="min-h-11 rounded-full bg-accent/70 px-5 text-sm font-medium hover:bg-accent lg:min-h-10"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(JSON.stringify(prefs, null, 2));
                setTransferMsg("Settings copied — paste them on the other device.");
              } catch {
                setImportText(JSON.stringify(prefs, null, 2));
                setTransferMsg("Copy was blocked — your settings are in the box below to copy manually.");
              }
            }}
          >
            Copy settings
          </button>
          <label className="sr-only" htmlFor="settings-import">
            Paste settings JSON to import
          </label>
          <textarea
            id="settings-import"
            value={importText}
            onChange={(event) => setImportText(event.target.value)}
            placeholder="Paste settings JSON…"
            maxLength={20000}
            rows={3}
            className="w-full min-w-0 rounded-none border-0 border-b border-input bg-transparent px-1 py-2 text-sm outline-none focus:border-primary focus:shadow-[inset_0_-2px_0_0_var(--primary)]"
          />
          <button
            type="button"
            disabled={!importText.trim()}
            className="min-h-11 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 lg:min-h-10"
            onClick={() => {
              try {
                const parsed: unknown = JSON.parse(importText);
                if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
                // Merge over current: a partial paste ({"theme":"light"})
                // must not silently reset every unspecified setting.
                const merged = parsePrefs({ ...prefsRef.current, ...(parsed as Record<string, unknown>) });
                // Imported notifications-on is not permission: never show
                // the switch on while the browser blocks notifications.
                const notifBlocked = merged.notifications && (!("Notification" in window) || Notification.permission !== "granted");
                if (notifBlocked) merged.notifications = false;
                update(merged);
                setImportText("");
                setTransferMsg(notifBlocked ? "Settings applied — notifications stayed off (browser permission not granted)." : "Settings applied on this device.");
              } catch {
                setTransferMsg("That does not look like settings JSON — nothing changed.");
              }
            }}
          >
            Apply pasted settings
          </button>
        </span>
      </div>
      <div className={rowClass("reset defaults")}>
        <span>
          <Title icon="reset">Reset</Title>
          <span data-description className="mt-1 block text-sm text-muted-foreground">Back to defaults on this device.</span>
        </span>
        {confirmingReset ? (
          <span className="flex flex-wrap items-center gap-1" onKeyDown={(e) => { if (e.key === "Escape") { setConfirmingReset(false); requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-reset-settings]')?.focus()); } }}>
            <button
              type="button"
              className="min-h-11 rounded-full bg-destructive px-5 text-sm font-medium text-white hover:opacity-90 lg:min-h-10"
              onClick={() => { setConfirmingReset(false); update(DEFAULT_PREFS); requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-reset-settings]')?.focus()); }}
            >
              Confirm reset
            </button>
            <button
              type="button"
              autoFocus
              className="min-h-11 rounded-full px-5 text-sm font-medium hover:bg-accent lg:min-h-10"
              onClick={() => { setConfirmingReset(false); requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('[data-reset-settings]')?.focus()); }}
            >
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            data-reset-settings
            className="min-h-11 w-full rounded-full px-5 text-sm font-medium text-destructive hover:bg-accent sm:w-auto lg:min-h-10"
            onClick={() => setConfirmingReset(true)}
          >
            Reset settings
          </button>
        )}
      </div>
      </div>
    </div>
  );
}
