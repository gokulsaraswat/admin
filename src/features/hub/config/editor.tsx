"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { hubConfigSchema, type HubConfig, type HubTile } from "@gokulsaraswat/config";
import { publishHubConfig, type PublishState } from "./actions";
import { TileRow } from "./tile-row";

type RowErrors = Partial<Record<keyof HubTile, string>>;

/** The four other live apps, matching the hub's bundled config: the right first publish, and the only tiles Add can create (no dead tiles for undeployed apps). */
const LIVE_APP_DEFAULTS: HubTile[] = [
  { id: "portfolio", name: "Portfolio", href: "https://bestportofolio.vercel.app/", mode: "external", enabled: true },
  { id: "admin", name: "Super Admin", href: "https://admin-eta-six-83.vercel.app/login", mode: "external", enabled: true },
  { id: "gspace", name: "GSpace", href: "https://g-space-mauve.vercel.app/", mode: "external", enabled: true },
  { id: "studio", name: "InkForge (Markdown Studio)", href: "https://gokulsaraswat.github.io/Markdown-studio/", mode: "external", enabled: true },
];

function validate(config: HubConfig) {
  const result = hubConfigSchema.safeParse(config);
  const rows: RowErrors[] = config.apps.map(() => ({}));
  const general: string[] = [];
  if (!result.success) {
    for (const issue of result.error.issues) {
      const [, index, key] = issue.path;
      if (typeof index === "number" && typeof key === "string") rows[index][key as keyof HubTile] ??= issue.message;
      else general.push(issue.message);
    }
  }
  return { valid: result.success, rows, general };
}

export function HubConfigEditor({ initial, publicUrl, published }: { initial: HubConfig; publicUrl: string; published: boolean }) {
  const [tiles, setTiles] = useState<HubTile[]>(initial.apps);
  const [saved, setSaved] = useState(JSON.stringify(initial.apps));
  const [state, action, pending] = useActionState<PublishState, FormData>(async (prev, data) => {
    const next = await publishHubConfig(prev, data);
    if (next.publishedAt) setSaved(JSON.stringify((JSON.parse(String(data.get("config"))) as HubConfig).apps));
    return next;
  }, {});

  const config: HubConfig = { version: 1, apps: tiles };
  const { valid, rows, general } = useMemo(() => validate({ version: 1, apps: tiles }), [tiles]);
  const dirty = JSON.stringify(tiles) !== saved;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = (i: number, tile: HubTile) => setTiles((t) => t.map((x, j) => (j === i ? tile : x)));
  const move = (i: number, delta: -1 | 1) =>
    setTiles((t) => {
      const next = [...t];
      [next[i], next[i + delta]] = [next[i + delta], next[i]];
      return next;
    });
  const addable = LIVE_APP_DEFAULTS.filter((d) => !tiles.some((t) => t.id === d.id));
  const add = () => {
    const next = addable[0];
    if (next) setTiles((t) => [...t, { ...next }]);
  };

  return (
    <form action={action} className="mt-6 grid gap-4">
      <input type="hidden" name="config" value={JSON.stringify(config)} />
      {tiles.length === 0 ? (
        <div className="border-y border-border py-5">
          <p className="font-medium">No tiles yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Add a tile for each app the hub should show.</p>
          <button type="button" onClick={() => setTiles(LIVE_APP_DEFAULTS)} className="mt-4 min-h-11 rounded-md bg-primary px-4 font-medium text-primary-foreground hover:opacity-90">
            Use the four live apps
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {tiles.map((tile, i) => (
            <TileRow key={i} tile={tile} index={i} count={tiles.length} errors={rows[i]}
              onChange={(t) => update(i, t)} onMove={(d) => move(i, d)} onRemove={() => setTiles((t) => t.filter((_, j) => j !== i))} />
          ))}
        </ul>
      )}
      {general.map((g) => (
        <p key={g} role="alert" className="text-sm text-destructive">{g}</p>
      ))}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-border glass-nav py-2.5 safe-bottom">
        <button type="button" onClick={add} disabled={addable.length === 0} title={addable.length === 0 ? "Every live app already has a tile" : undefined} className="min-h-11 rounded-md border border-border px-4 hover:bg-accent disabled:opacity-50">
          Add tile
        </button>
        <span className="flex-1" />
        {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
        {!dirty && state.publishedAt && <p className="text-sm text-muted-foreground">Published. The hub picks it up within a minute.</p>}
        <button type="submit" disabled={!valid || !dirty || pending} className="min-h-11 rounded-md bg-primary px-5 font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">
          {pending ? "Publishing…" : "Publish"}
        </button>
      </div>
      <p className="break-all text-xs text-muted-foreground">
        {published || state.publishedAt ? (
          <>Public file: <a className="underline" href={publicUrl} target="_blank" rel="noreferrer">{publicUrl}</a></>
        ) : (
          <>Public file (created on first publish): {publicUrl}</>
        )}
      </p>
    </form>
  );
}
