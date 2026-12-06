/**
 * Date helpers with no dependencies, so they can be unit-tested on their own.
 * The scoring module never reads the clock. Callers decide what "today" is and pass it in.
 */

/** The calendar date in the viewer's own timezone, as YYYY-MM-DD. */
export function localIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
