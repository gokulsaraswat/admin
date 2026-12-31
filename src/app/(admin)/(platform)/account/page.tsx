import type { Metadata } from "next";
import { accountErrorMessage } from "@/features/account/messages";
import { IdentityList } from "@/features/account/identity-list";
import { LinkButtons } from "@/features/account/link-buttons";
import { loadIdentities } from "@/features/account/load";

export const metadata: Metadata = { title: "Connected accounts · G Crew" };

export default async function Account({ searchParams }: PageProps<"/account">) {
  const [{ identities, problem }, { error }] = await Promise.all([loadIdentities(), searchParams]);
  const callbackError = typeof error === "string" ? accountErrorMessage(error) : null;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-5 safe-bottom sm:px-6 lg:px-8">
      <h1 className="text-xl font-semibold">Connected accounts</h1>
      <p className="mt-1 text-muted-foreground">
        One account, every provider: link GitHub, Google and email here and sign in once for all apps. Same verified email joins automatically.
      </p>
      {callbackError && (
        <p role="alert" className="mt-4 border-l-2 border-destructive py-1 pl-3 text-sm text-destructive">
          {callbackError}
        </p>
      )}
      {problem ? (
        <p role="alert" className="mt-6 border-l-2 border-destructive py-1 pl-3 text-sm text-destructive">
          {problem}
        </p>
      ) : (
        <>
          <section className="mt-6">
            <h2 className="mb-2 text-sm font-medium text-muted-foreground">Linked</h2>
            <IdentityList identities={identities} />
          </section>
          <section className="mt-6">
            <h2 className="mb-2 text-sm font-medium text-muted-foreground">Link another</h2>
            <LinkButtons linked={identities.map((i) => i.provider)} />
          </section>
        </>
      )}
    </main>
  );
}
