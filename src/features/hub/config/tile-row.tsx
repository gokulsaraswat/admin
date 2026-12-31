"use client";

import { appIds, tileModes, type HubTile } from "@gokulsaraswat/config";

const modeLabel: Record<HubTile["mode"], string> = {
  bundled: "Bundled (inside the hub app)",
  remote: "Remote (path on this domain)",
  external: "External (another website)",
};

const field = "min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-2.5 text-sm lg:min-h-10";

interface TileRowProps {
  tile: HubTile;
  index: number;
  count: number;
  errors: Partial<Record<keyof HubTile, string>>;
  onChange: (tile: HubTile) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}

export function TileRow({ tile, index, count, errors, onChange, onMove, onRemove }: TileRowProps) {
  const id = `tile-${index}`;
  return (
    <li className="grid gap-3 px-1 py-4 sm:grid-cols-2 sm:px-2 xl:grid-cols-[8rem_1fr_1fr_14rem_auto] xl:items-start">
      <label className="grid gap-1 text-xs text-muted-foreground">
        App
        <select className={field} value={tile.id} onChange={(e) => onChange({ ...tile, id: e.target.value as HubTile["id"] })}>
          {appIds.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        {errors.id && <span className="text-destructive">{errors.id}</span>}
      </label>
      <label className="grid gap-1 text-xs text-muted-foreground">
        Name on the tile
        <input className={field} value={tile.name} onChange={(e) => onChange({ ...tile, name: e.target.value })} />
        {errors.name && <span className="text-destructive">{errors.name}</span>}
      </label>
      <label className="grid gap-1 text-xs text-muted-foreground">
        Link
        <input
          className={field}
          value={tile.href}
          placeholder={tile.mode === "external" ? "https://…" : "/path"}
          aria-describedby={errors.href ? `${id}-href` : undefined}
          onChange={(e) => onChange({ ...tile, href: e.target.value })}
        />
        {errors.href && <span id={`${id}-href`} className="text-destructive">{errors.href}</span>}
      </label>
      <label className="grid gap-1 text-xs text-muted-foreground">
        Opens as
        <select className={field} value={tile.mode} onChange={(e) => onChange({ ...tile, mode: e.target.value as HubTile["mode"] })}>
          {tileModes.map((m) => (
            <option key={m} value={m}>{modeLabel[m]}</option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap items-center gap-1 sm:col-span-2 xl:col-span-1 xl:pt-5">
        <label className="mr-1 flex min-h-11 cursor-pointer items-center gap-2 pr-2 text-sm">
          <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={tile.enabled} onChange={(e) => onChange({ ...tile, enabled: e.target.checked })} />
          Shown
        </label>
        <button type="button" className="grid size-11 place-items-center rounded-md text-lg hover:bg-accent disabled:opacity-40 lg:size-10" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${tile.name || tile.id} up`}>↑</button>
        <button type="button" className="grid size-11 place-items-center rounded-md text-lg hover:bg-accent disabled:opacity-40 lg:size-10" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${tile.name || tile.id} down`}>↓</button>
        <button type="button" className="min-h-11 rounded-md px-3 text-destructive hover:bg-accent lg:min-h-10" onClick={onRemove}>Remove</button>
      </div>
    </li>
  );
}
