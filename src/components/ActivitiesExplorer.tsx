"use client";

import { useEffect, useMemo, useState } from "react";
import type { Activity } from "@/types";
import { ActivityCard } from "@/components/ActivityCard";
import { FilterChips } from "@/components/FilterChips";
import {
  matchesActivityFilter,
  searchActivities,
  type ActivityFilterId,
} from "@/lib/activity-filters";

const STATUSES: { id: ActivityFilterId; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "registration", label: "報名中" },
  { id: "upcoming", label: "即將開始" },
  { id: "ongoing", label: "進行中" },
  { id: "finished", label: "已結束" },
  { id: "disrupted", label: "延期或取消" },
];

const DETAIL_FILTERS = [
  { label: "計分", options: [{ id: "scored", label: "計分項目" }, { id: "unscored", label: "非計分項目" }] },
  { label: "賽制", options: [{ id: "individual", label: "個人賽" }, { id: "team", label: "團體賽" }] },
  { label: "形式", options: [{ id: "online", label: "線上活動" }, { id: "offline", label: "實體活動" }] },
] satisfies { label: string; options: { id: ActivityFilterId; label: string }[] }[];

type DetailFilter = (typeof DETAIL_FILTERS)[number]["label"];

const DEFAULT_DETAILS: Record<DetailFilter, ActivityFilterId> = {
  計分: "all",
  賽制: "all",
  形式: "all",
};

type ActivitiesExplorerProps = {
  activities: Activity[];
  /** @deprecated Site is dark-first; prop kept for call-site compatibility. */
  dark?: boolean;
};

export function ActivitiesExplorer({ activities }: ActivitiesExplorerProps) {
  const [filter, setFilter] = useState<ActivityFilterId>("all");
  const [query, setQuery] = useState("");
  const [details, setDetails] = useState(DEFAULT_DETAILS);
  const activeDetails = Object.values(details).filter((value) => value !== "all").length;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const q = new URLSearchParams(window.location.search).get("q");
      if (q) setQuery(q);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const filtered = useMemo(() => {
    const byFilter = activities.filter((activity) =>
      matchesActivityFilter(activity, filter) &&
      Object.values(details).every((detail) => matchesActivityFilter(activity, detail)),
    );
    return searchActivities(byFilter, query).sort(
      (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
    );
  }, [activities, details, filter, query]);

  return (
    <div>
      <div className="mb-8 space-y-4 bg-dark-gray p-5">
        <label className="block">
          <span className="mb-2 block text-sm font-bold">搜尋活動</span>
          <input
            type="search"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="活動名稱、地點、關鍵字…"
            className="w-full border-2 border-white/20 bg-ink px-4 py-3 text-base text-chalk placeholder:text-muted focus:border-brand-yellow"
          />
        </label>
        <FilterChips
          label="活動狀態"
          options={STATUSES}
          touch
          value={filter}
          onChange={(id) => setFilter(id as ActivityFilterId)}
        />
        <details className="border-t border-white/20 pt-2">
          <summary data-keep-order className="min-h-11 cursor-pointer py-2 text-sm font-bold text-brand-yellow">
            更多篩選{activeDetails > 0 && `（${activeDetails}）`}
          </summary>
          <div className="grid gap-3 pt-2 sm:grid-cols-3">
            {DETAIL_FILTERS.map(({ label, options }) => (
              <label key={label} className="flex flex-col gap-1 text-sm text-chalk">
                {label}
                <select
                  className="min-h-11 border border-white/30 bg-ink px-3 text-chalk scheme-dark"
                  value={details[label]}
                  onChange={(event) => {
                    const value = options.find((option) => option.id === event.target.value)?.id ?? "all";
                    setDetails((current) => ({ ...current, [label]: value }));
                  }}
                >
                  <option value="all">不限</option>
                  {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
              </label>
            ))}
          </div>
        </details>
      </div>

      <p role="status" data-keep-order className="mb-4 text-sm font-bold text-muted">
        共 {filtered.length} 場活動
      </p>

      {filtered.length === 0 ? (
        <div className="border-2 border-dashed border-white/20 bg-dark-gray p-10 text-center">
          <p className="font-bold">找不到符合條件的活動。</p>
          <p className="mt-2 text-sm text-muted">
            試著清空搜尋或放寬篩選條件。
          </p>
          <button
            type="button"
            className="btn-dark-outline mt-4 text-sm"
            onClick={() => {
              setFilter("all");
              setDetails(DEFAULT_DETAILS);
              setQuery("");
            }}
          >
            重設篩選
          </button>
        </div>
      ) : (
        <div className="grid gap-0.5">
          {filtered.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} />
          ))}
        </div>
      )}
    </div>
  );
}
