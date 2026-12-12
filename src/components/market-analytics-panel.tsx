import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { HarvestRow } from "@/lib/columns";
import { formatTrieu, formatVnd } from "@/lib/format";
import { buildMarketBreakdown } from "@/lib/market-analytics";

export function MarketAnalyticsPanel({
  rows,
  cleanMedian,
  p25,
  p75,
}: {
  rows: HarvestRow[];
  cleanMedian: number | null;
  p25: number | null;
  p75: number | null;
}) {
  const breakdown = useMemo(() => buildMarketBreakdown(rows), [rows]);

  const hasChart = breakdown.histogram.length >= 2;
  const hasGroups = breakdown.groups.length >= 2;
  if (!hasChart && !hasGroups) {
    return (
      <div className="border-t border-line px-4 py-3 text-xs text-muted">
        Cần ít nhất 2 mức giá hoặc nhóm khu vực khác nhau để dựng biểu đồ phân bổ.
      </div>
    );
  }

  return (
    <div className="border-t border-line bg-paper/35 p-4">
      <div className="grid gap-4 lg:grid-cols-12">
        {hasChart && (
          <div className={hasGroups ? "lg:col-span-7" : "lg:col-span-12"}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-xs text-muted">
              <span className="font-semibold text-ink">Phổ phân bổ mức giá</span>
              {p25 != null && cleanMedian != null && p75 != null && (
                <span className="tabular-nums">
                  Vùng giá tập trung (P25–P75):{" "}
                  <strong className="text-ink">
                    {p25 >= 100_000 ? formatTrieu(p25) : p25.toLocaleString("vi-VN")} –{" "}
                    {p75 >= 100_000 ? formatTrieu(p75) : p75.toLocaleString("vi-VN")}
                  </strong>
                </span>
              )}
            </div>
            <div className="h-48 w-full rounded-md border border-line bg-sheet p-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={breakdown.histogram}
                  margin={{ top: 8, right: 8, bottom: 4, left: -16 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--color-line)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "var(--color-muted)" }}
                    axisLine={{ stroke: "var(--color-line)" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--color-muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--color-paper)" }}
                    contentStyle={{
                      backgroundColor: "var(--color-sheet)",
                      borderColor: "var(--color-line)",
                      borderRadius: "6px",
                      fontSize: "12px",
                      color: "var(--color-ink)",
                    }}
                    formatter={(val: unknown) => [`${String(val)} mục`, "Số lượng"]}
                  />
                  <Bar dataKey="count" fill="var(--color-stamp)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {hasGroups && (
          <div className={hasChart ? "lg:col-span-5" : "lg:col-span-12"}>
            <div className="mb-2 flex items-baseline justify-between text-xs text-muted">
              <span className="font-semibold text-ink">Top {breakdown.groupDimensionLabel}</span>
              {(breakdown.personalCount > 0 || breakdown.shopCount > 0) && (
                <span className="tabular-nums">
                  Cá nhân {breakdown.personalCount} · Cửa hàng {breakdown.shopCount}
                </span>
              )}
            </div>
            <ul className="flex flex-col divide-y divide-line rounded-md border border-line bg-sheet">
              {breakdown.groups.slice(0, 5).map((group) => (
                <li
                  key={group.groupKey}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-ink">{group.label}</span>
                  <span className="shrink-0 text-muted tabular-nums">
                    {group.count} mục
                    {group.medianPrice != null
                      ? ` · TV ${group.medianPrice >= 100_000 ? formatTrieu(group.medianPrice) : formatVnd(group.medianPrice)}`
                      : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
