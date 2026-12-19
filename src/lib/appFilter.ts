import type { AppDef, CategoryId } from "@/lib/types";

export type AppFilterId = CategoryId | "all" | "favorites" | "pinned";

export interface AppFilterInput {
  filter: AppFilterId;
  term: string;
  pinned: string[];
  favorites: string[];
}

/** Free-text matching across name, URL and description. */
export function matchesTerm(app: AppDef, term: string): boolean {
  const needle = term.trim().toLowerCase();
  if (!needle) return true;
  return (
    app.name.toLowerCase().includes(needle) ||
    app.url.toLowerCase().includes(needle) ||
    (app.description ?? "").toLowerCase().includes(needle)
  );
}

/** Category / favourites / pinned filtering for the App Hub. */
export function matchesFilter(
  app: AppDef,
  { filter, pinned, favorites }: AppFilterInput
): boolean {
  if (filter === "favorites") return favorites.includes(app.id);
  if (filter === "pinned") return pinned.includes(app.id);
  if (filter === "all") return true;
  return app.categories.includes(filter);
}

export function filterApps(
  apps: AppDef[],
  input: AppFilterInput
): AppDef[] {
  return apps.filter(
    (app) => matchesFilter(app, input) && matchesTerm(app, input.term)
  );
}

/** The "Pinned to top" strip only shows on the unsearched All Apps view. */
export function showPinnedStrip(
  filter: AppFilterId,
  term: string,
  pinnedAppCount: number
): boolean {
  return filter === "all" && term.trim() === "" && pinnedAppCount > 0;
}

/**
 * Apps listed under a category. When the pinned strip is visible the pinned
 * apps are removed here so no app is ever rendered twice.
 */
export function appsForCategory(
  filtered: AppDef[],
  categoryId: CategoryId,
  { showStrip, pinned }: { showStrip: boolean; pinned: string[] }
): AppDef[] {
  return filtered.filter(
    (app) =>
      app.categories.includes(categoryId) &&
      !(showStrip && pinned.includes(app.id))
  );
}
