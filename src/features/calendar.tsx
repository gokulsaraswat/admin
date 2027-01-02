"use client";
import { useEffect, useState } from "react";
import { CALENDAR_KEY, CALENDAR_KINDS, CAL_LINK_KEY, OPEN_COUNTS_KEY, parseCalendar, topCounts, validCalLink, type CalendarItem } from "@/lib/entries";
import { readPrefs } from "@/lib/prefs";

/** Personal content calendar (on this device) + Cal.com booking-link
 *  structure for later + device-only analytics summary. Nothing here
 *  publishes or books anything by itself. */
export function Calendar() {
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<string>("Post");
  const [cal, setCal] = useState("");
  const [savedCal, setSavedCal] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [top, setTop] = useState<{ id: string; count: number }[]>([]);
  const [analyticsOn, setAnalyticsOn] = useState(true);

  useEffect(() => {
    try {
      setItems(parseCalendar(localStorage.getItem(CALENDAR_KEY)));
      const link = validCalLink(localStorage.getItem(CAL_LINK_KEY) ?? "");
      setSavedCal(link); setCal(link ?? "");
      setTop(topCounts(localStorage.getItem(OPEN_COUNTS_KEY)));
    } catch { /* storage blocked: calendar still usable this visit */ }
    setAnalyticsOn(readPrefs().analytics);
  }, []);

  const persist = (next: CalendarItem[]) => {
    setItems(next);
    try { localStorage.setItem(CALENDAR_KEY, JSON.stringify(next)); } catch { setNote("Could not save on this device — storage is blocked or full."); }
  };
  const add = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !title.trim()) { setNote("Pick a date and write a title first."); return; }
    persist(parseCalendar([...items, { id: `${date}-${Date.now()}`, date, title: title.trim(), kind }]));
    setTitle(""); setNote("Added to your calendar on this device.");
  };
  const saveCal = () => {
    const link = validCalLink(cal);
    if (!link) { setNote("That is not a Cal.com booking link (https://cal.com/…). Nothing saved."); return; }
    try { localStorage.setItem(CAL_LINK_KEY, link); } catch { setNote("Could not save on this device — storage is blocked or full."); return; }
    setSavedCal(link); setNote("Cal.com link saved. Booking opens there when you share it.");
  };
  const field = "min-h-11 rounded-full bg-accent/70 px-4 text-sm outline-none focus-visible:outline-2 focus-visible:outline-[var(--ring)]";

  return (
    <div className="grid gap-6">
      <section aria-label="Add to calendar" className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="cal-date">Date</label>
          <input id="cal-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
          <label className="sr-only" htmlFor="cal-kind">Kind</label>
          <select id="cal-kind" value={kind} onChange={(e) => setKind(e.target.value)} className={field}>
            {CALENDAR_KINDS.map((k) => <option key={k}>{k}</option>)}
          </select>
          <label className="sr-only" htmlFor="cal-title">Title</label>
          <input id="cal-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) add(); }}
            placeholder="What goes out / happens?" className={`${field} min-w-48 flex-1`} />
          <button type="button" onClick={add} className="min-h-11 rounded-full bg-primary px-5 font-semibold text-primary-foreground">Add</button>
        </div>
        {note && <p role="status" className="text-sm text-muted-foreground">{note}</p>}
      </section>

      <section aria-label="Your calendar">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing planned yet — add your first post, project or personal date above. Saved on this device only.</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {items.map((item) => (
              <li key={item.id} className="flex min-h-11 items-center gap-3 py-1.5">
                <time dateTime={item.date} className="shrink-0 text-sm font-semibold tabular-nums">{item.date}</time>
                <span className="shrink-0 rounded-full bg-accent/70 px-2.5 py-1 text-xs font-medium">{item.kind}</span>
                <span className="min-w-0 flex-1 truncate">{item.title}</span>
                <button type="button" aria-label={`Remove ${item.title}`} onClick={() => persist(items.filter((i) => i.id !== item.id))}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground">✕</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Booking link" className="grid gap-2">
        <h2 className="font-semibold">Book me (Cal.com, later)</h2>
        <p className="text-sm text-muted-foreground">Paste your Cal.com booking link once — it is saved here ready to show on Portfolio/G Mobilize. Nothing is booked from this page.</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="cal-link">Cal.com booking link</label>
          <input id="cal-link" type="url" inputMode="url" value={cal} maxLength={300} onChange={(e) => setCal(e.target.value)}
            placeholder="https://cal.com/your-name" className={`${field} min-w-56 flex-1`} />
          <button type="button" onClick={saveCal} className="min-h-11 rounded-full bg-accent/70 px-4 font-medium">Save link</button>
          {savedCal && <a href={savedCal} target="_blank" rel="noreferrer" aria-label="Open your Cal.com booking page (opens in new tab)" className="flex min-h-11 items-center rounded-full bg-accent/70 px-4 font-medium">Open booking ↗</a>}
        </div>
      </section>

      <section aria-label="Analytics on this device" className="grid gap-2">
        <h2 className="font-semibold">Analytics <span className="text-sm font-normal text-muted-foreground">· this device only, anonymous</span></h2>
        {!analyticsOn ? (
          <p className="text-sm text-muted-foreground">Analytics is off in Settings — nothing is counted.</p>
        ) : top.length === 0 ? (
          <p className="text-sm text-muted-foreground">No opens counted yet. Opening apps from Overview counts here — what was opened, never who.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {top.map(({ id, count }) => (
              <li key={id} className="flex min-h-11 items-center gap-2 rounded-full bg-accent/70 px-4 text-sm">
                <span className="font-medium capitalize">{id}</span><span className="tabular-nums text-muted-foreground">×{count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
