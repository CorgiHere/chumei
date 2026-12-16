import type { Activity, ActivityStatus } from "@/types";

const OPEN_STATUSES: ActivityStatus[] = [
  "registration_open",
  "registration_closing",
  "waitlist",
];

export type ActivityFilterId =
  | "all"
  | "registration"
  | "upcoming"
  | "ongoing"
  | "finished"
  | "disrupted"
  | "scored"
  | "unscored"
  | "individual"
  | "team"
  | "online"
  | "offline";

export function matchesActivityFilter(
  activity: Activity,
  filter: ActivityFilterId,
): boolean {
  switch (filter) {
    case "all":
      return true;
    case "registration":
      return OPEN_STATUSES.includes(activity.status);
    case "upcoming":
      return (
        activity.status === "upcoming" ||
        activity.status === "announced" ||
        (activity.status === "registration_open" &&
          new Date(activity.startAt) > new Date())
      );
    case "ongoing":
      return activity.status === "ongoing";
    case "finished":
      return activity.status === "finished";
    case "disrupted":
      return (
        activity.status === "postponed" || activity.status === "cancelled"
      );
    case "scored":
      return activity.isScored;
    case "unscored":
      return !activity.isScored;
    case "individual":
      return activity.format === "individual";
    case "team":
      return activity.format === "team";
    case "online":
      return activity.categories.includes("線上活動") || activity.venue.id === "online";
    case "offline":
      return (
        activity.categories.includes("實體活動") || activity.venue.id !== "online"
      );
    default:
      return true;
  }
}

export function searchActivities(
  activities: Activity[],
  query: string,
): Activity[] {
  const q = query.trim().toLowerCase();
  if (!q) return activities;
  return activities.filter((a) => {
    const hay = [
      a.title,
      a.subtitle,
      a.tagline,
      a.description,
      a.venue.name,
      ...a.categories,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Days since the epoch on the Taipei calendar (UTC+8, no daylight saving). */
function taipeiDay(time: Date): number {
  return Math.floor((time.getTime() + 8 * 60 * 60 * 1000) / DAY_MS);
}

export function isSameDay(iso: string, date = new Date()): boolean {
  return taipeiDay(new Date(iso)) === taipeiDay(date);
}

/** Weeks run Monday to Sunday. */
export function isThisWeek(iso: string, date = new Date()): boolean {
  // Day 0 (1970-01-01) was a Thursday, so shifting by 3 starts each block of 7 on a Monday.
  const week = (time: Date) => Math.floor((taipeiDay(time) + 3) / 7);
  return week(new Date(iso)) === week(date);
}
