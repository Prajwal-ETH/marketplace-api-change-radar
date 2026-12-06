"use client";

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { scoreRecords } from "@/data/dataset";
import type { Change } from "@/data/types";
import { localIsoDate } from "@/lib/dates";

/**
 * The reference date ("today") for every deadline calculation in the app.
 *
 * - In the browser it is the visitor's own current calendar date, re-checked every 30 seconds and
 *   whenever the tab regains focus, so a page left open past midnight updates by itself.
 * - During server rendering and hydration it is the date the site was built. That keeps the
 *   server HTML and the first client render identical (no hydration mismatch). It is replaced
 *   by the real date immediately after hydration.
 *
 * The scoring module itself never reads a clock: it is always handed this date.
 */
const BUILD_DATE = process.env.NEXT_PUBLIC_BUILD_DATE ?? "2026-11-30";

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 30_000);
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const getSnapshot = () => localIsoDate(new Date());
const getServerSnapshot = () => BUILD_DATE;

export type Dataset = {
  /** Reference date, YYYY-MM-DD. */
  asOf: string;
  /** Every record, scored against `asOf`. */
  changes: Change[];
  /** Unresolved records only. */
  open: Change[];
};

const DatasetContext = createContext<Dataset | null>(null);

export function DatasetProvider({ children }: { children: ReactNode }) {
  const asOf = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const value = useMemo<Dataset>(() => {
    const changes = scoreRecords(asOf);
    return { asOf, changes, open: changes.filter((c) => c.status !== "Closed") };
  }, [asOf]);
  return <DatasetContext.Provider value={value}>{children}</DatasetContext.Provider>;
}

/** The scored dataset and the reference date it was scored against. One source for every page. */
export function useDataset(): Dataset {
  const v = useContext(DatasetContext);
  if (!v) throw new Error("useDataset must be used inside <DatasetProvider>");
  return v;
}
