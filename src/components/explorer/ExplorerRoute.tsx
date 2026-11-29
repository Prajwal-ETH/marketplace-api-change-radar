"use client";

import { useSearchParams } from "next/navigation";
import { ChangeExplorer } from "./ChangeExplorer";

/** Reads ?q= (set by the header search) and seeds the Explorer. A new q remounts it. */
export function ExplorerRoute() {
  const q = useSearchParams().get("q") ?? "";
  return <ChangeExplorer key={q} initialQuery={q} />;
}
