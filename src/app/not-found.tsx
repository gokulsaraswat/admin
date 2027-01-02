import { ErrorParty } from "@/components/error-party";

export default function NotFound() {
  return <ErrorParty kind="not-found" code="404" />;
}
