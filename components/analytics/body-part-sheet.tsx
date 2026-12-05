"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { Check, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveBodyPart } from "@/lib/api";
import { BODY_PART_LABELS } from "@/lib/body-parts";
import { cn } from "@/lib/utils";
import type { BodyPartDto, ExerciseSummaryDto } from "@/lib/types";

interface Props {
  item: BodyPartDto;
  open: boolean;
  logged: ExerciseSummaryDto[]; // every exercise the user has logged
  onClose: () => void;
}

/** Pick which logged exercises train this body part. The parent re-mounts it on every open, so the picks start fresh. */
export function BodyPartSheet({ item, open, logged, onClose }: Props) {
  const { mutate } = useSWRConfig();
  const [selected, setSelected] = useState(() => new Set(item.exercises.map((e) => e.id)));
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [initial] = useState(selected); // keeps this part's exercises at the top

  const q = query.trim().toLowerCase();
  const rows = logged
    .filter((e) => e.name.toLowerCase().includes(q))
    .sort((a, b) => Number(initial.has(b.id)) - Number(initial.has(a.id)) || a.name.localeCompare(b.name));

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const save = async () => {
    setSaving(true);
    try {
      await saveBodyPart({ part: item.part, exerciseIds: [...selected] });
      await mutate((key) => typeof key === "string" && key.startsWith("/api/body-parts"));
      toast.success(`${BODY_PART_LABELS[item.part]} updated`);
      onClose();
    } catch {
      toast.error("Couldn't save that. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} showSwipeHandle>
      <DrawerContent className="mx-auto w-full sm:max-w-md">
        <DrawerHeader>
          <DrawerTitle className="text-lg">{BODY_PART_LABELS[item.part]}</DrawerTitle>
          <p className={cn("text-sm", item.hit ? "text-brand" : "text-muted-foreground")}>
            {item.hit ? "Trained this week" : "Not trained yet this week"}
          </p>
        </DrawerHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="relative px-4 pb-2">
            <Search className="pointer-events-none absolute left-7 top-1/2 size-4 -translate-y-[70%] text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your exercises" className="h-11 rounded-xl pl-9 text-base" />
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto px-4 py-2">
            {rows.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {logged.length === 0 ? "Log some exercises first, then assign them here." : "No exercises match your search."}
              </p>
            )}
            {rows.map((e) => {
              const on = selected.has(e.id);
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => toggle(e.id)}
                  aria-pressed={on}
                  className="flex w-full items-center justify-between rounded-xl border border-border/60 bg-card px-4 py-3 text-left active:bg-accent"
                >
                  <span className="font-medium">{e.name}</span>
                  <span className={cn("flex size-6 items-center justify-center rounded-full border", on ? "border-brand bg-brand text-brand-foreground" : "border-border")}>
                    {on && <Check className="size-4" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <DrawerFooter>
          <Button size="lg" className="h-12 rounded-xl text-base" onClick={save} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            Save
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
