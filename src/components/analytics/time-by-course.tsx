"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface CourseData {
  courseId: string | null;
  courseName: string;
  courseColor: string;
  totalMinutes: number;
}

interface TimeByCourseProps {
  data: CourseData[];
}

export function TimeByCourse({ data }: TimeByCourseProps) {
  const totalMinutes = data.reduce((sum, d) => sum + d.totalMinutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  if (data.length === 0 || totalMinutes === 0) {
    return (
      <p className="text-sm text-[var(--muted-foreground)] text-center py-8">
        No study sessions yet
      </p>
    );
  }

  return (
    <div>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="totalMinutes"
            nameKey="courseName"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={2}
            strokeWidth={0}
          >
            {data.map((entry, index) => (
              <Cell key={index} fill={entry.courseColor} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              color: "var(--popover-foreground)",
            }}
            labelStyle={{ color: "var(--popover-foreground)" }}
            itemStyle={{ color: "var(--popover-foreground)" }}
            formatter={(value: number) => [
              `${(value / 60).toFixed(1)} hrs`,
              "Time",
            ]}
          />
          <text
            x="50%"
            y="48%"
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-[var(--card-foreground)]"
            style={{ fontSize: 20, fontWeight: 700 }}
          >
            {totalHours}
          </text>
          <text
            x="50%"
            y="60%"
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-[var(--muted-foreground)]"
            style={{ fontSize: 11 }}
          >
            hours
          </text>
        </PieChart>
      </ResponsiveContainer>

      <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center mt-2">
        {data.map((entry, index) => (
          <div key={index} className="flex items-center gap-1.5 text-sm">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: entry.courseColor }}
            />
            <span className="text-[var(--card-foreground)]">
              {entry.courseName}
            </span>
            <span className="text-[var(--muted-foreground)]">
              {(entry.totalMinutes / 60).toFixed(1)}h
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
