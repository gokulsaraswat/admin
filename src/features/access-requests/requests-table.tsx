import { hasRole } from "@gokulsaraswat/auth";
import type { UserRole } from "@gokulsaraswat/config";
import { DecideForm } from "./decide-form";
import type { AccessRequest } from "./types";

interface RequestsTableProps {
  requests: readonly AccessRequest[];
  roles: readonly UserRole[];
  superAdmin: boolean;
}

const statusStyle: Record<AccessRequest["status"], string> = {
  pending: "bg-accent text-foreground",
  approved: "bg-muted text-muted-foreground",
  denied: "bg-muted text-destructive",
};

// DB ids/roles are storage values, never UI words (Ft: no Admin word in
// UI) — a request for the crew app showed raw "admin · admin".
const appLabel: Record<AccessRequest["app"], string> = {
  hub: "G Mobilize", admin: "G Crew", portfolio: "Portfolio", gspace: "GSpace",
  studio: "InkForge", gym: "Gym", converter: "Converter",
};
const roleLabel: Record<AccessRequest["requested_role"], string> = { member: "Employee", admin: "Crew lead" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });
const columns = ["Email", "Name", "App", "Requested", "Status", "Created"];
const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
};

export function RequestsTable({ requests, roles, superAdmin }: RequestsTableProps) {
  return (
    <>
      <ul className="mt-4 divide-y divide-border border-y border-border lg:hidden">
        {requests.map((r) => {
          const canDecide = superAdmin || (hasRole(roles, r.app, "admin") && r.status !== "approved");
          return (
            <li key={r.id} className="px-1 py-3">
              <div className="flex items-start gap-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium" title={r.email}>{r.email}</span>
                  <span className="block text-sm text-muted-foreground">
                    {[r.name, appLabel[r.app], roleLabel[r.requested_role]].filter(Boolean).join(" · ")} ·{" "}
                    <time dateTime={r.created_at}>{formatDate(r.created_at)}</time>
                  </span>
                </span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs capitalize ${statusStyle[r.status]}`}>{r.status}</span>
              </div>
              {canDecide && (
                <div className="mt-2">
                  <DecideForm request={r} canGrantAdmin={superAdmin} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-4 hidden overflow-x-auto overscroll-x-contain border-y border-border lg:block">
      <table className="w-full min-w-[46rem] text-left text-sm">
        <thead className="border-b border-border text-xs text-muted-foreground">
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col" className="px-3 py-2 font-medium">{c}</th>
            ))}
            <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {requests.map((r) => {
            const canDecide = superAdmin || (hasRole(roles, r.app, "admin") && r.status !== "approved");
            return (
              <tr key={r.id} className="align-middle">
                <td className="max-w-56 truncate px-3 py-2.5 font-medium" title={r.email}>{r.email}</td>
                <td className="max-w-44 truncate px-3 py-2.5 text-muted-foreground" title={r.name ?? undefined}>{r.name ?? "-"}</td>
                <td className="px-3 py-2.5">{appLabel[r.app]}</td>
                <td className="px-3 py-2.5">{roleLabel[r.requested_role]}</td>
                <td className="px-3 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-xs capitalize ${statusStyle[r.status]}`}>{r.status}</span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">
                  <time dateTime={r.created_at}>{formatDate(r.created_at)}</time>
                </td>
                <td className="px-3 py-2.5">{canDecide && <DecideForm request={r} canGrantAdmin={superAdmin} />}</td>
              </tr>
            );
          })}
        </tbody>
        </table>
      </div>
    </>
  );
}
