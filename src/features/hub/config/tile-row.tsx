"use client";

import { appIds, tileModes, type HubTile } from "@gokulsaraswat/config";

const modeLabel: Record<HubTile["mode"], string> = {
  bundled: "Bundled (inside the hub app)",
  remote: "Remote (path on this domain)",
  external: "External (another website)",
};

const field = "min-h-11 w-full min-w-0 rounded-none border-0 border-b border-input bg-transparent px-1 text-sm outline-none transition-colors duration-150 focus:border-primary focus:shadow-[inset_0_-2px_0_0_var(--primary)] aria-[invalid=true]:border-destructive lg:min-h-10";

interface TileRowProps {
  uid: number;
  tile: HubTile;
  index: number;
  count: number;
  errors: Partial<Record<keyof HubTile, string>>;
  onChange: (tile: HubTile) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}

export function TileRow({ uid, tile, index, count, errors, onChange, onMove, onRemove }: TileRowProps) {
  // Stable per tile (uid), not per position: error ids must not jump rows on move.
  const id = `tile-${uid}`;
  return (
    <li data-row-uid={uid} className="grid gap-3 px-1 py-4 sm:grid-cols-2 sm:px-2 2xl:grid-cols-[8rem_1fr_1fr_14rem_auto] 2xl:items-start">
      <label className="grid min-w-0 gap-1 text-xs text-muted-foreground">
        App
        <select className={field} value={tile.id} aria-invalid={errors.id ? true : undefined} aria-describedby={errors.id ? `${id}-id` : undefined} onChange={(e) => onChange({ ...tile, id: e.target.value as HubTile["id"] })}>
          {appIds.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        {errors.id && <span id={`${id}-id`} className="text-destructive">{errors.id}</span>}
      </label>
      <label className="grid min-w-0 gap-1 text-xs text-muted-foreground">
        Name on the tile
        <input className={field} value={tile.name} maxLength={80} autoComplete="off" aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? `${id}-name` : undefined} onChange={(e) => onChange({ ...tile, name: e.target.value })} />
        {errors.name && <span id={`${id}-name`} className="text-destructive">{errors.name}</span>}
      </label>
      <label className="grid min-w-0 gap-1 text-xs text-muted-foreground">
        Link
        <input
          className={field}
          value={tile.href}
          maxLength={2048}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          inputMode="url"
          spellCheck={false}
          placeholder={tile.mode === "external" ? "https://…" : "/path"}
          aria-invalid={errors.href ? true : undefined}
          aria-describedby={errors.href ? `${id}-href` : undefined}
          onChange={(e) => onChange({ ...tile, href: e.target.value })}
        />
        {errors.href && <span id={`${id}-href`} className="text-destructive">{errors.href}</span>}
      </label>
      <label className="grid min-w-0 gap-1 text-xs text-muted-foreground">
        Opens as
        <select className={field} value={tile.mode} aria-invalid={errors.mode ? true : undefined} aria-describedby={errors.mode ? `${id}-mode` : undefined} onChange={(e) => onChange({ ...tile, mode: e.target.value as HubTile["mode"] })}>
          {tileModes.map((m) => (
            <option key={m} value={m}>{modeLabel[m]}</option>
          ))}
        </select>
        {errors.mode && <span id={`${id}-mode`} className="text-destructive">{errors.mode}</span>}
      </label>
      <div className="flex flex-wrap items-center gap-1 sm:col-span-2 2xl:col-span-1 2xl:pt-5">
        <label className="mr-1 flex min-h-11 cursor-pointer items-center gap-2 pr-2 text-sm">
          <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={tile.enabled} onChange={(e) => onChange({ ...tile, enabled: e.target.checked })} />
          Shown
        </label>
        <button type="button" className="grid size-11 place-items-center rounded-full text-lg hover:bg-accent disabled:opacity-40 lg:size-10" disabled={index === 0} data-action="up" onClick={() => onMove(-1)} aria-label={`Move ${tile.name || tile.id} up`}>↑</button>
        <button type="button" className="grid size-11 place-items-center rounded-full text-lg hover:bg-accent disabled:opacity-40 lg:size-10" disabled={index === count - 1} data-action="down" onClick={() => onMove(1)} aria-label={`Move ${tile.name || tile.id} down`}>↓</button>
        <button type="button" data-action="remove" aria-label={`Remove ${tile.name || tile.id} tile`} className="min-h-11 rounded-full px-3 text-destructive hover:bg-accent lg:min-h-10" onClick={onRemove}>Remove</button>
      </div>
    </li>
  );
}
