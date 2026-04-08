"use client";

interface HeatMapData {
  date: string;
  minutes: number;
}

interface StudyHeatMapProps {
  data: HeatMapData[];
}

interface Cell {
  date: string;
  minutes: number;
  dayOfWeek: number; // 0=Mon, 6=Sun
  weekIndex: number;
}

function getColor(minutes: number, max: number): string {
  if (minutes === 0) return "var(--muted)";
  const intensity = minutes / max;
  if (intensity < 0.25) return "#0e4429";
  if (intensity < 0.5) return "#006d32";
  if (intensity < 0.75) return "#26a641";
  return "#39d353";
}

export function StudyHeatMap({ data }: StudyHeatMapProps) {
  if (data.length === 0) return null;

  const maxMinutes = Math.max(...data.map((d) => d.minutes), 1);

  // Build cells: each date mapped to its grid position
  const cells: Cell[] = [];
  const firstDate = new Date(data[0].date + "T00:00:00");

  // Find the Monday of or before the first date
  const jsDay = firstDate.getUTCDay(); // 0=Sun
  const monOffset = (jsDay + 6) % 7; // days since Monday
  const gridStart = new Date(firstDate);
  gridStart.setUTCDate(gridStart.getUTCDate() - monOffset);

  // Build a lookup for quick access
  const minutesByDate = new Map<string, number>();
  for (const d of data) {
    minutesByDate.set(d.date, d.minutes);
  }

  // Fill from gridStart through the last date in data, padding leading empty cells
  const lastDate = new Date(data[data.length - 1].date + "T00:00:00");
  const totalDays =
    Math.floor(
      (lastDate.getTime() - gridStart.getTime()) / (1000 * 60 * 60 * 24)
    ) + 1;

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(gridStart);
    d.setUTCDate(d.getUTCDate() + i);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
    const dayOfWeek = i % 7; // 0=Mon since gridStart is Monday
    const weekIndex = Math.floor(i / 7);

    cells.push({
      date: key,
      minutes: minutesByDate.get(key) ?? 0,
      dayOfWeek,
      weekIndex,
    });
  }

  // Calculate month labels
  const weeks = Math.ceil(totalDays / 7);
  const monthLabels: { label: string; col: number }[] = [];
  let lastMonth = -1;

  for (let w = 0; w < weeks; w++) {
    // Use the Monday of each week
    const d = new Date(gridStart);
    d.setUTCDate(d.getUTCDate() + w * 7);
    const month = d.getUTCMonth();
    if (month !== lastMonth) {
      monthLabels.push({
        label: d.toLocaleDateString("en-US", {
          month: "short",
          timeZone: "UTC",
        }),
        col: w,
      });
      lastMonth = month;
    }
  }

  const dayLabels = ["M", "", "W", "", "F", "", ""];

  return (
    <div className="overflow-x-auto">
      {/* Month labels */}
      <div className="flex mb-1 ml-6">
        <div
          className="grid grid-rows-1 grid-flow-col gap-1"
          style={{ gridAutoColumns: "14px" }}
        >
          {Array.from({ length: weeks }).map((_, w) => {
            const ml = monthLabels.find((m) => m.col === w);
            return (
              <div
                key={w}
                className="text-[10px] text-[var(--muted-foreground)] h-4 w-3.5"
              >
                {ml?.label ?? ""}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex">
        {/* Day labels */}
        <div className="flex flex-col gap-1 mr-1 shrink-0">
          {dayLabels.map((label, i) => (
            <div
              key={i}
              className="h-3.5 text-[10px] text-[var(--muted-foreground)] flex items-center justify-end w-4"
            >
              {label}
            </div>
          ))}
        </div>

        {/* Grid */}
        <div
          className="grid grid-rows-7 grid-flow-col gap-1"
          style={{ gridAutoColumns: "14px" }}
        >
          {cells.map((cell) => (
            <div
              key={cell.date}
              className="h-3.5 w-3.5 rounded-sm"
              style={{ backgroundColor: getColor(cell.minutes, maxMinutes) }}
              title={`${cell.date}: ${cell.minutes} min`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
