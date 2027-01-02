"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { hubConfigSchema, type HubConfig, type HubTile } from "@gokulsaraswat/config";
import { publishHubConfig, type PublishState } from "./actions";
import { TileRow } from "./tile-row";

type RowErrors = Partial<Record<keyof HubTile, string>>;

/** The four other live apps, matching the hub's bundled config: the right first publish, and the only tiles Add can create (no dead tiles for undeployed apps). */
const LIVE_APP_DEFAULTS: HubTile[] = [
  { id: "gspace", name: "GSpace", href: "https://g-space-mauve.vercel.app/", mode: "external", enabled: true },
  { id: "portfolio", name: "Portfolio", href: "https://bestportofolio.vercel.app/", mode: "external", enabled: true },
  { id: "admin", name: "G Crew", href: "https://admin-eta-six-83.vercel.app/login", mode: "external", enabled: true },
  { id: "studio", name: "InkForge (Markdown Studio)", href: "https://gokulsaraswat.github.io/Markdown-studio/", mode: "external", enabled: true },
];

function validate(config: HubConfig) {
  const result = hubConfigSchema.safeParse(config);
  const rows: RowErrors[] = config.apps.map(() => ({}));
  const general: string[] = [];
  if (!result.success) {
    for (const issue of result.error.issues) {
      const [, index, key] = issue.path;
      if (typeof index === "number" && rows[index] && typeof key === "string") rows[index][key as keyof HubTile] ??= issue.message;
      else general.push(issue.message);
    }
  }
  return { valid: result.success, rows, general };
}

interface Row { uid: number; tile: HubTile }

export function HubConfigEditor({ initial, publicUrl, published }: { initial: HubConfig; publicUrl: string; published: boolean }) {
  // Stable row ids: index keys made move/remove reuse the wrong row's DOM
  // (focus and field state followed the position, not the tile).
  const nextUid = useRef(initial.apps.length);
  const [rowsState, setRowsState] = useState<Row[]>(() => initial.apps.map((tile, uid) => ({ uid, tile })));
  const tiles = rowsState.map((r) => r.tile);
  const replaceTiles = (next: HubTile[]) => setRowsState(next.map((tile) => ({ uid: nextUid.current++, tile })));
  const [announcement, setAnnouncement] = useState("");
  const [saved, setSaved] = useState(JSON.stringify(initial.apps));
  const [state, action, pending] = useActionState<PublishState, FormData>(async (prev, data) => {
    const next = await publishHubConfig(prev, data);
    if (next.publishedAt) setSaved(JSON.stringify((JSON.parse(String(data.get("config"))) as HubConfig).apps));
    return next;
  }, {});

  // Publish disables itself while pending and again once clean, so keyboard
  // focus fell to <body> after every publish/error. Land back on a live
  // control in the publish bar instead.
  const publishBar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!state.publishedAt && !state.error) return;
    if (document.activeElement === document.body) {
      const target = publishBar.current?.querySelector<HTMLButtonElement>('button[type="submit"]:not([disabled]), button[data-action="add"]:not([disabled])');
      (target ?? document.querySelector<HTMLElement>("#main"))?.focus();
    }
  }, [state]);

  const config: HubConfig = { version: 1, apps: tiles };
  const { valid, rows, general } = useMemo(() => validate({ version: 1, apps: rowsState.map((r) => r.tile) }), [rowsState]);
  const dirty = JSON.stringify(tiles) !== saved;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    // beforeunload never fires for in-app (sidebar/dock) navigation, so a
    // stray tap silently discarded unpublished tile edits.
    const guardNav = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const dest = new URL(link.href, window.location.href);
      if (dest.origin !== window.location.origin || dest.pathname === window.location.pathname) return;
      if (!window.confirm("Discard unpublished tile changes?")) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", guardNav, true);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("click", guardNav, true); };
  }, [dirty]);

  const update = (i: number, tile: HubTile) => setRowsState((prev) => prev.map((r, j) => (j === i ? { ...r, tile } : r)));
  const move = (i: number, delta: -1 | 1) =>
    setRowsState((prev) => {
      const next = [...prev];
      [next[i], next[i + delta]] = [next[i + delta], next[i]];
      return next;
    });
  const remove = (i: number) => setRowsState((prev) => prev.filter((_, j) => j !== i));
  // Move/remove re-render rows: without this, keyboard focus drops to <body>
  // (the moved-to-edge button also becomes disabled). Land on the same tile's
  // still-enabled control, or the neighbouring tile after a removal.
  const focusRowControl = (uid: number, actions: string[]) => {
    requestAnimationFrame(() => {
      for (const action of actions) {
        const el = document.querySelector<HTMLButtonElement>(`li[data-row-uid="${uid}"] button[data-action="${action}"]:not([disabled])`);
        if (el) { el.focus(); return; }
      }
      document.querySelector<HTMLButtonElement>('button[type="submit"]:not([disabled]), button[data-action="add"]:not([disabled])')?.focus();
    });
  };
  const addable = LIVE_APP_DEFAULTS.filter((d) => !tiles.some((t) => t.id === d.id));
  const add = () => {
    const next = addable[0];
    if (next) {
      const uid = nextUid.current++;
      setRowsState((prev) => [...prev, { uid, tile: { ...next } }]);
      setAnnouncement(`${next.name} tile added at the end. Publish to make it live.`);
      // Adding the last addable tile disables Add: focus would drop to
      // <body>. Land on the new tile's Remove control instead.
      if (addable.length === 1) focusRowControl(uid, ["remove"]);
    }
  };

  return (
    <form
      action={action}
      className="mt-6 grid gap-4"
      onKeyDown={(event) => {
        // Enter inside a tile field implicitly submitted the form —
        // publishing the live G Mobilize config from a keystroke meant
        // to finish typing a name/link. Publish is the button only.
        const target = event.target as HTMLElement;
        if (event.key === "Enter" && target.closest("input, select")) event.preventDefault();
      }}
    >
      <input type="hidden" name="config" value={JSON.stringify(config)} />
      <fieldset disabled={pending} aria-busy={pending} className="grid gap-4 border-0 p-0 m-0 min-w-0">
      {tiles.length === 0 ? (
        <div className="border-y border-border py-5">
          <p className="font-medium">No tiles yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Add a tile for each app G Mobilize should show.</p>
          <button type="button" data-action="use-live-apps" onClick={() => { replaceTiles(LIVE_APP_DEFAULTS.map((t) => ({ ...t }))); setAnnouncement("Four live app tiles added. Publish to make them live."); requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('li[data-row-uid] button[data-action="remove"]')?.focus()); }} className="mt-4 min-h-11 rounded-full bg-primary px-4 font-medium text-primary-foreground hover:opacity-90">
            Use the four live apps
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {tiles.map((tile, i) => (
            <TileRow key={rowsState[i].uid} uid={rowsState[i].uid} tile={tile} index={i} count={tiles.length} errors={rows[i]}
              onChange={(t) => update(i, t)} onMove={(d) => { move(i, d); setAnnouncement(`${tile.name || tile.id} moved ${d < 0 ? "up" : "down"} to position ${i + d + 1} of ${tiles.length}.`); focusRowControl(rowsState[i].uid, [d < 0 ? "up" : "down", d < 0 ? "down" : "up", "remove"]); }}
              onRemove={() => { const neighbour = rowsState[i + 1] ?? rowsState[i - 1]; remove(i); setAnnouncement(`${tile.name || tile.id} tile removed. Publish to make it live.`); if (neighbour) focusRowControl(neighbour.uid, ["remove"]); else requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('button[data-action="use-live-apps"], button[data-action="add"]:not([disabled])')?.focus()); }} />
          ))}
        </ul>
      )}
      </fieldset>
      {general.map((g, i) => (
        <p key={`${i}-${g}`} role="alert" className="text-sm text-destructive">{g}</p>
      ))}
      <div ref={publishBar} data-publish-bar data-print-hide className="sticky bottom-[calc(4.625rem+env(safe-area-inset-bottom))] flex flex-wrap items-center gap-3 rounded-2xl border border-border glass-nav px-3 py-2.5 shadow-lg md:bottom-0 md:rounded-none md:border-x-0 md:border-b-0 md:px-0 md:pb-[max(0.625rem,env(safe-area-inset-bottom))] md:shadow-none">
        <button type="button" data-action="add" onClick={add} disabled={addable.length === 0 || pending} aria-label={addable[0] ? `Add ${addable[0].name} tile` : "Add tile"} title={addable.length === 0 ? "Every live app already has a tile" : undefined} className="min-h-11 rounded-full bg-accent/70 px-4 hover:bg-accent disabled:opacity-50">
          Add tile
        </button>
        <span className="flex-1" />
        {state.error && <p role="alert" className="order-first basis-full text-sm text-destructive sm:order-none sm:basis-auto">{state.error}</p>}
        {!dirty && state.publishedAt && <p role="status" className="order-first basis-full text-sm text-muted-foreground sm:order-none sm:basis-auto">Published. G Mobilize picks it up within a few minutes.</p>}
        <span role="status" className="sr-only">{announcement}</span>
        <button type="submit" disabled={!valid || !dirty || pending} className="min-h-11 rounded-full bg-primary px-5 font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">
          {pending ? "Publishing…" : "Publish"}
        </button>
      </div>
      <p className="break-all text-xs text-muted-foreground">
        {published || state.publishedAt ? (
          <>Public file: <a className="inline-flex min-h-11 items-center break-all underline underline-offset-4" href={publicUrl} target="_blank" rel="noreferrer" aria-label={`${publicUrl} (opens in new tab)`}>{publicUrl}</a></>
        ) : (
          <>Public file (created on first publish): {publicUrl}</>
        )}
      </p>
    </form>
  );
}
