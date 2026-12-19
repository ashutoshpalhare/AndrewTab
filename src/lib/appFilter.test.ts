import { describe, expect, it } from "vitest";
import type { AppDef } from "@/lib/types";
import {
  appsForCategory,
  filterApps,
  matchesTerm,
  showPinnedStrip,
} from "./appFilter";

const apps: AppDef[] = [
  {
    id: "github",
    name: "GitHub",
    url: "https://github.com",
    categories: ["dev"],
    description: "Code, review and ship",
  },
  {
    id: "gemini",
    name: "Gemini",
    url: "https://gemini.google.com",
    categories: ["ai-chat", "google"],
  },
  {
    id: "gdrive",
    name: "Google Drive",
    url: "https://drive.google.com",
    categories: ["google"],
  },
  {
    id: "notion",
    name: "Notion",
    url: "https://www.notion.so",
    categories: ["email", "career"],
  },
];

const base = {
  term: "",
  pinned: [],
  favorites: ["github"],
};

describe("filterApps", () => {
  it("returns everything for the All apps view", () => {
    expect(filterApps(apps, { ...base, filter: "all" })).toHaveLength(4);
  });

  it("filters by category", () => {
    const google = filterApps(apps, { ...base, filter: "google" });
    expect(google.map((a) => a.id)).toEqual(["gemini", "gdrive"]);
  });

  it("filters by favourites and pinned", () => {
    expect(filterApps(apps, { ...base, filter: "favorites" }).map((a) => a.id)).toEqual([
      "github",
    ]);
    expect(
      filterApps(apps, { ...base, filter: "pinned", pinned: ["notion"] }).map(
        (a) => a.id
      )
    ).toEqual(["notion"]);
  });

  it("matches free text across name, URL and description", () => {
    expect(filterApps(apps, { ...base, filter: "all", term: "ship" }).map((a) => a.id)).toEqual([
      "github",
    ]);
    // Both Gemini and Google Drive live on google.com subdomains.
    expect(
      filterApps(apps, { ...base, filter: "all", term: "gemini.google" }).map((a) => a.id)
    ).toEqual(["gemini"]);
    expect(
      filterApps(apps, { ...base, filter: "all", term: "GOOGLE.COM" }).map((a) => a.id)
    ).toEqual(["gemini", "gdrive"]);
  });

  it("is case-insensitive and trims the term", () => {
    expect(matchesTerm(apps[0], "  git  ")).toBe(true);
  });
});

describe("showPinnedStrip", () => {
  it("only shows for the unsearched All apps view with pinned apps", () => {
    expect(showPinnedStrip("all", "", 2)).toBe(true);
    expect(showPinnedStrip("all", "git", 2)).toBe(false);
    expect(showPinnedStrip("dev", "", 2)).toBe(false);
    expect(showPinnedStrip("all", "", 0)).toBe(false);
  });
});

describe("appsForCategory", () => {
  it("excludes pinned apps while the pinned strip is visible", () => {
    const filtered = filterApps(apps, {
      ...base,
      filter: "all",
      pinned: ["github"],
    });
    const dev = appsForCategory(filtered, "dev", {
      showStrip: true,
      pinned: ["github"],
    });
    expect(dev).toHaveLength(0);
  });

  it("keeps pinned apps in categories when the strip is hidden", () => {
    const filtered = filterApps(apps, {
      ...base,
      filter: "all",
      pinned: ["github"],
    });
    const dev = appsForCategory(filtered, "dev", {
      showStrip: false,
      pinned: ["github"],
    });
    expect(dev.map((a) => a.id)).toEqual(["github"]);
  });

  it("includes multi-category apps in each relevant category", () => {
    const filtered = filterApps(apps, { ...base, filter: "all" });
    const chat = appsForCategory(filtered, "ai-chat", {
      showStrip: false,
      pinned: [],
    });
    expect(chat.map((a) => a.id)).toEqual(["gemini"]);
  });
});
