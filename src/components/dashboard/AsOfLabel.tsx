"use client";

import { formatDate } from "@/lib/format";
import { useDataset } from "@/lib/reference-date";

/** Shows which date every deadline on the page is measured from. */
export function AsOfLabel() {
  const { asOf } = useDataset();
  return <p className="text-[13px] text-mute">Deadlines measured from today, {formatDate(asOf)}</p>;
}
