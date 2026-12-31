"use client";

import { useEffect, useState } from "react";
import { applyPrefs, DEFAULT_PREFS, readPrefs, type Prefs } from "@/lib/prefs";

const row = "grid gap-2 px-1 py-3.5 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:px-2";
const select = "min-h-11 w-full rounded-md border border-input bg-background px-2.5 text-sm sm:w-44 lg:min-h-10";

export function SettingsForm() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);

  useEffect(() => setPrefs(readPrefs()), []);

  const update = (patch: Partial<Prefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    applyPrefs(next);
  };

  return (
    <div className="mt-4 divide-y divide-border border-y border-border">
      <label className={row}>
        <span>
          <span className="block font-medium">Theme</span>
          <span className="block text-sm text-muted-foreground">Light, dark, or follow this device.</span>
        </span>
        <select className={select} value={prefs.theme} onChange={(e) => update({ theme: e.target.value as Prefs["theme"] })}>
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      <label className={row}>
        <span>
          <span className="block font-medium">Density</span>
          <span className="block text-sm text-muted-foreground">Spacing in lists and navigation.</span>
        </span>
        <select className={select} value={prefs.density} onChange={(e) => update({ density: e.target.value as Prefs["density"] })}>
          <option value="comfortable">Comfortable</option>
          <option value="compact">Compact</option>
        </select>
      </label>
      <label className={row}>
        <span>
          <span className="block font-medium">Text size</span>
          <span className="block text-sm text-muted-foreground">Larger text everywhere in the admin.</span>
        </span>
        <select className={select} value={prefs.textSize} onChange={(e) => update({ textSize: e.target.value as Prefs["textSize"] })}>
          <option value="small">Small</option>
          <option value="normal">Normal</option>
          <option value="large">Large</option>
        </select>
      </label>
      <label className={row}>
        <span>
          <span className="block font-medium">Hide apps without an admin area here</span>
          <span className="block text-sm text-muted-foreground">Only apps with an admin area show, everywhere.</span>
        </span>
        <input type="checkbox"
          className="size-5 shrink-0 accent-primary"
          checked={prefs.hideNotReady}
          onChange={(e) => update({ hideNotReady: e.target.checked })}
        />
      </label>
      <label className={row}>
        <span>
          <span className="block font-medium">Reduce motion</span>
          <span className="block text-sm text-muted-foreground">Calm transitions everywhere in the admin.</span>
        </span>
        <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={prefs.reduceMotion} onChange={(e) => update({ reduceMotion: e.target.checked })} />
      </label>
      <label className={row}>
        <span>
          <span className="block font-medium">Glass navigation</span>
          <span className="block text-sm text-muted-foreground">Blurred nav/overlays; off = solid surfaces.</span>
        </span>
        <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={prefs.glass} onChange={(e) => update({ glass: e.target.checked })} />
      </label>
      <div className={row}>
        <span>
          <span className="block font-medium">Reset</span>
          <span className="block text-sm text-muted-foreground">Back to defaults on this device.</span>
        </span>
        <button
          type="button"
          className="min-h-11 w-full rounded-md border border-border px-4 text-sm font-medium hover:bg-accent sm:w-auto lg:min-h-10"
          onClick={() => update(DEFAULT_PREFS)}
        >
          Reset settings
        </button>
      </div>
    </div>
  );
}
