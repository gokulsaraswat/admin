import { connection, headers } from "next/server";
import { languageForCountry } from "@/lib/locale";
/** IP-country language suggestion only; no IP is stored or returned. */
export async function GET() {
  await connection();
  const h = await headers();
  const country = h.get("x-vercel-ip-country") ?? "";
  return Response.json({ country: country || null, language: languageForCountry(country) }, { headers: { "cache-control": "no-store" } });
}
