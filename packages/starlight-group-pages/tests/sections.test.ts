import { describe, expect, test } from "vitest";

import type { OverviewGroup, OverviewLink } from "../libs/overview";
import {
  escapeHtml,
  getHeadingId,
  getHeadingIds,
  getHeadingTag,
  getLinkCardProps,
  getOverviewSections,
} from "../libs/sections";

function createOverviewLink(label: string): OverviewLink {
  return { type: "link", label, href: `/${label}/`, description: undefined };
}

describe("getOverviewSections", () => {
  test("groups consecutive links", () => {
    const group = { type: "group" as const, label: "G", entries: [] };

    expect(
      getOverviewSections([
        createOverviewLink("a"),
        createOverviewLink("b"),
        group,
        createOverviewLink("c"),
      ])
    ).toEqual([
      {
        type: "links",
        links: [createOverviewLink("a"), createOverviewLink("b")],
      },
      { type: "group", group },
      { type: "links", links: [createOverviewLink("c")] },
    ]);
  });
});

describe("getLinkCardProps", () => {
  test("escapes the title and description", () => {
    expect(
      getLinkCardProps({
        type: "link",
        label: "<b>",
        href: "/a/",
        description: "Tom & Jerry",
      })
    ).toEqual({
      description: "Tom &amp; Jerry",
      href: "/a/",
      title: "&lt;b&gt;",
    });
  });

  test("omits missing descriptions", () => {
    expect(getLinkCardProps(createOverviewLink("a"))).toEqual({
      href: "/a/",
      title: "a",
    });
  });
});

describe("getHeadingTag", () => {
  test("clamps the heading level", () => {
    expect(getHeadingTag(1)).toBe("h2");
    expect(getHeadingTag(3)).toBe("h3");
    expect(getHeadingTag(9)).toBe("h6");
  });
});

describe("getHeadingId", () => {
  test("slugifies labels", () => {
    expect(getHeadingId("Advanced Guides")).toBe("advanced-guides");
    expect(getHeadingId("Guías avanzadas!")).toBe("guias-avanzadas");
    expect(getHeadingId("概览")).toBe("概览");
  });
});

describe("getHeadingIds", () => {
  function createOverviewGroup(
    label: string,
    entries: OverviewGroup[] = []
  ): OverviewGroup {
    return { type: "group", label, entries };
  }

  test("numbers repeated labels in document order", () => {
    const nested = createOverviewGroup("Advanced");
    const first = createOverviewGroup("Guides", [nested]);
    const second = createOverviewGroup("Advanced");
    const third = createOverviewGroup("Advanced 1");

    const ids = getHeadingIds([first, second, third], new Set());

    expect(
      [first, nested, second, third].map((group) => ids.get(group))
    ).toEqual(["guides", "advanced", "advanced-1", "advanced-1-1"]);
  });

  test("avoids the IDs already used on the page", () => {
    const group = createOverviewGroup("Guides");
    const usedIds = new Set(["guides"]);

    expect(getHeadingIds([group], usedIds).get(group)).toBe("guides-1");
    expect(getHeadingIds([group], usedIds).get(group)).toBe("guides-2");
  });
});

describe("escapeHtml", () => {
  test("escapes HTML special characters", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;"
    );
  });
});
