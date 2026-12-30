import type { StarlightRouteData } from "@astrojs/starlight/route-data";

import type { OverviewEntry, OverviewGroup, OverviewLink } from "./overview";

const maxHeadingLevel = 6;

const htmlEscapes: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const pageHeadingIds = new WeakMap<StarlightRouteData, Set<string>>();

export function getOverviewSections(
  entries: OverviewEntry[]
): OverviewSection[] {
  return entries.reduce<OverviewSection[]>((sections, entry) => {
    const lastSection = sections.at(-1);

    if (entry.type === "group") {
      sections.push({ type: "group", group: entry });
    } else if (lastSection?.type === "links") {
      lastSection.links.push(entry);
    } else {
      sections.push({ type: "links", links: [entry] });
    }

    return sections;
  }, []);
}

export function getLinkCardProps(link: OverviewLink): LinkCardProps {
  return {
    href: link.href,
    title: escapeHtml(link.label),
    ...(link.description ? { description: escapeHtml(link.description) } : {}),
  };
}

export function getHeadingTag(level: number): HeadingTag {
  return `h${Math.min(Math.max(level, 2), maxHeadingLevel)}` as HeadingTag;
}

export function getHeadingId(label: string): string {
  return label
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

export function getHeadingIds(
  entries: OverviewEntry[],
  usedIds: Set<string>
): HeadingIds {
  const headingIds: HeadingIds = new Map();

  for (const entry of entries) {
    if (entry.type !== "group") continue;

    headingIds.set(entry, getUniqueHeadingId(entry.label, usedIds));

    for (const [group, id] of getHeadingIds(entry.entries, usedIds)) {
      headingIds.set(group, id);
    }
  }

  return headingIds;
}

export function getPageHeadingIds(route: StarlightRouteData): Set<string> {
  let usedIds = pageHeadingIds.get(route);

  if (!usedIds) {
    usedIds = new Set(route.headings.map(({ slug }) => slug));
    pageHeadingIds.set(route, usedIds);
  }

  return usedIds;
}

export function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) => htmlEscapes[character] ?? character
  );
}

function getUniqueHeadingId(label: string, usedIds: Set<string>): string {
  const baseId = getHeadingId(label);
  let id = baseId;

  for (let index = 1; usedIds.has(id); index++) {
    id = `${baseId}-${index}`;
  }

  usedIds.add(id);

  return id;
}

interface LinkCardProps {
  description?: string;
  href: string;
  title: string;
}

type HeadingIds = Map<OverviewGroup, string>;

type HeadingTag = "h2" | "h3" | "h4" | "h5" | "h6";

export type OverviewSection =
  | { type: "group"; group: OverviewGroup }
  | { type: "links"; links: OverviewLink[] };
