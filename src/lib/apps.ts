import type { AppId } from "@gokulsaraswat/config";

export type ManagedAppId = Exclude<AppId, "admin">;

export interface AppSection {
  slug: string;
  label: string;
  /** What the section is for, shown on its page until it is built. */
  description: string;
}

export interface AppMeta {
  id: ManagedAppId;
  name: string;
  /** Rail/dock micro-label (name's first word is wrong for "G Mobilize"). */
  shortName: string;
  mark: string;
  /** False until the app has an admin area here; rail/overview then link to its live site. */
  ready: boolean;
  /** The app's live site, for cross-links from this admin. Absent until it is deployed. */
  liveUrl?: string;
  sections: AppSection[];
}

/** Rail order. Colour per app: `--app-<id>` in globals.css (docs/DESIGN.md section 2). */
export const managedApps: readonly AppMeta[] = [
  {
    id: "portfolio",
    name: "Portfolio",
    shortName: "Portfolio",
    mark: "P",
    ready: true,
    liveUrl: "https://bestportofolio.vercel.app/",
    sections: [
      { slug: "posts", label: "Posts", description: "Ideas, drafts and published blog posts in one pipeline." },
      { slug: "projects", label: "Projects", description: "Projects with stack, diagrams, links and team." },
      { slug: "courses", label: "Courses", description: "Courses and their chapter trees, including linked posts and snippets." },
      { slug: "snippets", label: "Snippets", description: "Code snippets with tabs, demos and chatbot indexing." },
      { slug: "messages", label: "Messages", description: "Contact form inbox: read, replied, notes." },
      { slug: "comments", label: "Comments", description: "Visitor comments: edit or remove." },
      { slug: "chatbot", label: "Chatbot", description: "The site's AI assistant: on/off and what it knows." },
      { slug: "settings", label: "Site settings", description: "Profile, hero, appearance, features, SEO and footer." },
      { slug: "backup", label: "Backup", description: "Export and restore portfolio data, with a preview first." },
    ],
  },
  {
    id: "hub",
    name: "G Mobilize",
    shortName: "Mobilize",
    mark: "M",
    ready: true,
    liveUrl: "https://gokulmobilize.vercel.app/apps/",
    sections: [{ slug: "config", label: "Config", description: "The G Mobilize app tiles, published as config.json." }],
  },
  // Live apps without an admin area here yet: rail/overview link straight to the live site.
  { id: "gspace", name: "GSpace", shortName: "GSpace", mark: "S", ready: false, liveUrl: "https://g-space-mauve.vercel.app/", sections: [] },
  { id: "studio", name: "InkForge (Markdown Studio)", shortName: "InkForge", mark: "I", ready: false, liveUrl: "https://gokulsaraswat.github.io/Markdown-studio/", sections: [] },
  // Gym and Converter have no live site or admin area yet, so they are not listed
  // (a dimmed dead entry helps nobody). Re-add them here when they deploy.
];

export function getApp(id: ManagedAppId): AppMeta {
  const app = managedApps.find((a) => a.id === id);
  if (!app) throw new Error(`Unknown app ${id}`);
  return app;
}
