import type { MetadataRoute } from "next";

/** Private admin: robots.txt already disallows everything; an empty sitemap
 *  answers crawlers with 200 instead of a sign-in redirect. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [];
}
