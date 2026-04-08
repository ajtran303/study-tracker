const DEFAULT_TZ = "America/New_York";

export function dayBoundsInTz(date: Date, tz = DEFAULT_TZ): { start: Date; end: Date } {
  const parts = localDatePartsInTz(date, tz);
  const dateStr = `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
  const offset = offsetMsInTz(new Date(`${dateStr}T00:00:00`), tz);
  const start = new Date(new Date(`${dateStr}T00:00:00`).getTime() - offset);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

export function weekBoundsInTz(date: Date, tz = DEFAULT_TZ): { start: Date; end: Date } {
  const parts = localDatePartsInTz(date, tz);
  const d = new Date(parts.year, parts.month - 1, parts.day);
  const dayOfWeek = d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((dayOfWeek + 6) % 7));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 7);
  const startBounds = dayBoundsInTz(monday, tz);
  const endBounds = dayBoundsInTz(sunday, tz);
  return { start: startBounds.start, end: endBounds.start };
}

export function localDatePartsInTz(date: Date, tz = DEFAULT_TZ) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || "0");
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute"), second: get("second") };
}

export function offsetMsInTz(date: Date, tz = DEFAULT_TZ): number {
  const parts = localDatePartsInTz(date, tz);
  const local = new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return local.getTime() - date.getTime();
}
