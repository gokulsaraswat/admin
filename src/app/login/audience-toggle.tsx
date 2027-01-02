"use client";
import { useEffect, useState } from "react";
/** Cute small Customer/Employee toggle: a label preference only — it never
 *  grants access. Boss/crew-lead rights come from email + grants. */
export function AudienceToggle() {
  const [who, setWho] = useState<"customer" | "employee">("customer");
  useEffect(() => {
    const sync = () => { try { setWho(localStorage.getItem("gcrew-audience") === "employee" ? "employee" : "customer"); } catch {} };
    sync();
    const onStorage = (e: StorageEvent) => { if (e.key === "gcrew-audience" || e.key === null) sync(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const pick = (v: "customer" | "employee") => { setWho(v); try { localStorage.setItem("gcrew-audience", v); } catch {} };
  return (
    <div className="mb-4 flex flex-nowrap items-center gap-1.5" role="group" aria-label="I am a">
      {(["customer", "employee"] as const).map((v) => (
        <button key={v} type="button" aria-pressed={who === v} onClick={() => pick(v)}
          className={`min-h-11 shrink-0 whitespace-nowrap rounded-full px-3 text-sm font-medium capitalize transition-all duration-200 active:scale-95 ${who === v ? "bg-primary text-primary-foreground" : "bg-accent/70 text-muted-foreground hover:text-foreground"}`}>
          {v === "customer" ? "🛍 Customer" : "🌱 Employee"}
        </button>
      ))}
      <span className="min-w-0 flex-1 text-[11px] leading-tight text-muted-foreground">{who === "employee" ? "Crew tools unlock after the Boss adds you." : "Browse freely — sign-in is for everyone."}</span>
    </div>
  );
}
