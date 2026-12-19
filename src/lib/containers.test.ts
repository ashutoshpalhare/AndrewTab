import { describe, expect, it } from "vitest";
import { APPS } from "@/data/catalog";
import {
  DEFAULT_CONTAINERS,
  addAppToContainerList,
  cloneDefaultContainers,
  computeContainerDeleteImpact,
  computePopupPosition,
  migrateLegacyShortcuts,
  removeAppFromContainerList,
  reorderContainerAppsList,
  reorderList,
} from "./containers";

describe("DEFAULT_CONTAINERS", () => {
  it("contains all six required category folders with valid app IDs", () => {
    const names = DEFAULT_CONTAINERS.map((container) => container.name);
    expect(names).toEqual([
      "AI Tools",
      "Google Apps",
      "Social Media",
      "Dev & Coding",
      "Utilities & Tools",
      "Career",
    ]);

    const catalogIds = new Set(APPS.map((app) => app.id));
    DEFAULT_CONTAINERS.forEach((container) => {
      expect(container.appIds.length).toBeGreaterThan(0);
      container.appIds.forEach((id) => {
        expect(catalogIds.has(id)).toBe(true);
      });
    });
  });
});

describe("reorderList", () => {
  it("moves items forward and backward without mutating input", () => {
    const source = ["a", "b", "c", "d"];
    expect(reorderList(source, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(reorderList(source, 3, 1)).toEqual(["a", "d", "b", "c"]);
    expect(source).toEqual(["a", "b", "c", "d"]);
  });

  it("ignores invalid or no-op moves", () => {
    const source = ["a", "b"];
    expect(reorderList(source, 0, 0)).toBe(source);
    expect(reorderList(source, -1, 1)).toBe(source);
    expect(reorderList(source, 0, 9)).toBe(source);
  });
});

describe("container app operations", () => {
  it("adds without duplicates and removes only from the target folder", () => {
    const base = cloneDefaultContainers();
    const added = addAppToContainerList(base, "ai-tools", "github");
    expect(
      added.find((item) => item.id === "ai-tools")?.appIds.includes("github")
    ).toBe(true);

    const addedAgain = addAppToContainerList(added, "ai-tools", "github");
    const count = addedAgain
      .find((item) => item.id === "ai-tools")
      ?.appIds.filter((id) => id === "github").length;
    expect(count).toBe(1);

    const removed = removeAppFromContainerList(
      addedAgain,
      "ai-tools",
      "github"
    );
    expect(
      removed.find((item) => item.id === "ai-tools")?.appIds.includes("github")
    ).toBe(false);
    // Still present inside Dev & Coding
    expect(
      removed
        .find((item) => item.id === "dev-coding")
        ?.appIds.includes("github")
    ).toBe(true);
  });

  it("reorders apps inside a single folder only", () => {
    const base = cloneDefaultContainers();
    const ai = base.find((item) => item.id === "ai-tools")!;
    const first = ai.appIds[0];
    const second = ai.appIds[1];
    const next = reorderContainerAppsList(base, "ai-tools", 0, 1);
    const updated = next.find((item) => item.id === "ai-tools")!;
    expect(updated.appIds[0]).toBe(second);
    expect(updated.appIds[1]).toBe(first);
  });
});

describe("migrateLegacyShortcuts", () => {
  it("places unmapped legacy shortcuts into appropriate folders", () => {
    const customApp = {
      id: "custom_portal",
      name: "Portal",
      url: "https://portal.example.com",
      categories: ["dev" as const],
    };
    const migrated = migrateLegacyShortcuts(
      cloneDefaultContainers(),
      ["github", "custom_portal"],
      [...APPS, customApp]
    );
    const dev = migrated.find((item) => item.id === "dev-coding")!;
    expect(dev.appIds.filter((id) => id === "github")).toHaveLength(1);
    expect(dev.appIds).toContain("custom_portal");
  });
});

describe("computeContainerDeleteImpact", () => {
  it("separates shared apps from exclusive apps accurately", () => {
    const list = [
      {
        id: "one",
        name: "One",
        icon: "folder" as const,
        color: "#000",
        appIds: ["a", "b", "c"],
      },
      {
        id: "two",
        name: "Two",
        icon: "folder" as const,
        color: "#000",
        appIds: ["b", "d"],
      },
    ];
    expect(computeContainerDeleteImpact(list, "one")).toEqual({
      totalApps: 3,
      sharedApps: 1,
      exclusiveApps: 2,
    });
  });
});

describe("computePopupPosition", () => {
  it("clamps horizontally and vertically within the viewport", () => {
    const leftEdge = computePopupPosition(
      { left: 10, right: 90, top: 500, bottom: 580, width: 80, height: 80 },
      440,
      360,
      1280,
      720,
      16
    );
    expect(leftEdge.left).toBeGreaterThanOrEqual(16);
    expect(leftEdge.top).toBeGreaterThanOrEqual(16);
    expect(leftEdge.left + 440).toBeLessThanOrEqual(1264);
    expect(leftEdge.placement).toBe("above");

    const rightEdge = computePopupPosition(
      { left: 1180, right: 1260, top: 140, bottom: 220, width: 80, height: 80 },
      440,
      360,
      1280,
      720,
      16
    );
    expect(rightEdge.left + 440).toBeLessThanOrEqual(1264);
    expect(rightEdge.placement).toBe("below");
    expect(rightEdge.top + rightEdge.maxHeight).toBeLessThanOrEqual(704);
  });

  it("fits narrow mobile screens without overflowing", () => {
    const narrow = computePopupPosition(
      { left: 120, right: 200, top: 420, bottom: 500, width: 80, height: 80 },
      440,
      380,
      390,
      700,
      16
    );
    expect(narrow.left).toBe(16);
    expect(narrow.top).toBeGreaterThanOrEqual(16);
  });
});
