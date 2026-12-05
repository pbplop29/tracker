"use client";

import { useState } from "react";
import useSWR from "swr";
import { BodyFigure } from "@/components/analytics/body-figure";
import { BodyPartSheet } from "@/components/analytics/body-part-sheet";
import { jsonFetcher } from "@/lib/api";
import { BODY_PART_LABELS, weekStart, type BodyPart } from "@/lib/body-parts";
import { todayKey } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { BodyPartDto, ExerciseSummaryDto } from "@/lib/types";

export function BodyTab() {
  const { data } = useSWR<BodyPartDto[]>(`/api/body-parts?weekStart=${weekStart(todayKey())}`, jsonFetcher);
  const { data: logged } = useSWR<ExerciseSummaryDto[]>("/api/exercises", jsonFetcher, { revalidateOnFocus: false });
  // `opens` changes on every open so the sheet starts from the saved picks, not from an abandoned edit.
  const [sheet, setSheet] = useState<{ part: BodyPart; open: boolean; opens: number } | null>(null);

  if (!data) return <div className="h-96 animate-pulse rounded-2xl bg-muted" />;

  const hit = Object.fromEntries(data.map((p) => [p.part, p.hit])) as Record<BodyPart, boolean>;
  const open = (part: BodyPart) => setSheet((s) => ({ part, open: true, opens: (s?.opens ?? 0) + 1 }));
  const current = sheet && data.find((p) => p.part === sheet.part);

  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-muted-foreground">Hit this week</p>

      <div className="rounded-2xl border border-border/60 bg-card p-3">
        <BodyFigure hit={hit} onSelect={open} />
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {data.map((p) => (
          <button
            key={p.part}
            onClick={() => open(p.part)}
            className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1.5 text-sm active:bg-accent"
          >
            <span className={cn("size-2.5 rounded-full", p.hit ? "bg-brand" : "bg-muted-foreground/30")} />
            {BODY_PART_LABELS[p.part]}
          </button>
        ))}
      </div>

      {sheet && current && (
        <BodyPartSheet
          key={sheet.opens}
          item={current}
          open={sheet.open}
          logged={logged ?? []}
          onClose={() => setSheet((s) => s && { ...s, open: false })}
        />
      )}
    </div>
  );
}
