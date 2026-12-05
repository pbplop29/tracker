import type { BodyPartDto } from "./types";

export const BODY_PARTS = ["chest", "shoulders", "biceps", "triceps", "back", "abs", "legs"] as const;
export type BodyPart = (typeof BODY_PARTS)[number];

export const BODY_PART_LABELS: Record<BodyPart, string> = {
  chest: "Chest",
  shoulders: "Shoulders",
  biceps: "Biceps",
  triceps: "Triceps",
  back: "Back",
  abs: "Abs",
  legs: "Legs",
};

const toKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const toMs = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

/** The Monday of the week containing `date` (YYYY-MM-DD). Weeks run Monday to Sunday. */
export function weekStart(date: string): string {
  const sinceMonday = (new Date(toMs(date)).getUTCDay() + 6) % 7;
  return toKey(toMs(date) - sinceMonday * 86_400_000);
}

export const weekEnd = (start: string) => toKey(toMs(start) + 6 * 86_400_000);

/** One entry per body part: its assigned exercises, and whether any of them was logged this week. */
export function buildBodyParts(
  links: { part: string; id: string; name: string }[],
  loggedThisWeek: Set<string>
): BodyPartDto[] {
  return BODY_PARTS.map((part) => {
    const exercises = links.filter((l) => l.part === part).map(({ id, name }) => ({ id, name }));
    return { part, hit: exercises.some((e) => loggedThisWeek.has(e.id)), exercises };
  });
}
