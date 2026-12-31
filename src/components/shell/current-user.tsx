import Link from "next/link";
import { signOut } from "@/app/login/actions";

interface CurrentUserProps {
  email: string;
  superAdmin: boolean;
  /** Email links to /account (Connected accounts). Off where the shell's pages are not reachable. */
  accountLink?: boolean;
}

export function CurrentUser({ email, superAdmin, accountLink = true }: CurrentUserProps) {
  const who = (
    <>
      <span className="min-w-0 truncate">{email || "Signed in"}</span>
      {superAdmin && (
        <span className="shrink-0 rounded-full bg-sidebar-accent px-1.5 py-0.5 text-[11px] text-foreground">Super admin</span>
      )}
    </>
  );
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {accountLink ? (
        <Link
          href="/account"
          title={`${email} · Connected accounts`}
          className="flex min-h-11 min-w-0 flex-1 basis-32 items-center gap-1.5 rounded-full px-2 text-muted-foreground hover:text-foreground hover:underline lg:min-h-10"
        >
          {who}
        </Link>
      ) : (
        <span className="flex min-w-0 flex-1 basis-32 items-center gap-1.5 text-muted-foreground" title={email}>
          {who}
        </span>
      )}
      <form action={signOut} className="shrink-0">
        <button type="submit" className="min-h-11 rounded-full px-3 hover:bg-sidebar-accent lg:min-h-10">
          Sign out
        </button>
      </form>
    </div>
  );
}
