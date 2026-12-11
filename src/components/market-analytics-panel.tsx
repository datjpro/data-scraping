import { useMemo, useState } from "react";
import { BarChart3, ChevronDown, ChevronUp } from "lucide-react";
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
  const [open, setOpen] = useState(true);
  const breakdown = useMemo(() => buildMarketBreakdown(rows), [rows]);

  const hasChart = breakdown.histogram.length >= 2;
  const hasGroups = breakdown.groups.length >= 2;
  if (!hasChart && !hasGroups) return null;

  return (
    <div className="rounded-md border border-line bg-sheet p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="size-4 text-stamp" aria-hidden="true" />
          <h3 className="font-display text-xl text-ink">Phân tích dữ liệu &amp; phân bổ giá</h3>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-9 items-center gap-1 rounded border border-line px-2.5 text-xs text-muted hover:text-ink"
        >
          {open ? (
            <>
              Thu gọn
              <ChevronUp className="size-3.5" aria-hidden="true" />
            </>
          ) : (
            <>
              Mở biểu đồ
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      {open && (
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          {hasChart && (
            <div className={hasGroups ? "lg:col-span-7" : "lg:col-span-12"}>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-xs text-muted">
                <span>Phổ phân bổ mức giá</span>
                {p25 != null && cleanMedian != null && p75 != null && (
                  <span className="tabular-nums">
                    Vùng giá phổ biến (P25–P75):{" "}
                    <strong className="text-ink">
                      {p25 >= 100_000 ? formatTrieu(p25) : p25.toLocaleString("vi-VN")} –{" "}
                      {p75 >= 100_000 ? formatTrieu(p75) : p75.toLocaleString("vi-VN")}
                    </strong>
                  </span>
                )}
              </div>
              <div className="h-48 w-full rounded border border-line bg-paper/50 p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={breakdown.histogram} margin={{ top: 8, right: 8, bottom: 4, left: -16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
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
                <span>Top {breakdown.groupDimensionLabel}</span>
                {(breakdown.personalCount > 0 || breakdown.shopCount > 0) && (
                  <span className="tabular-nums">
                    Cá nhân {breakdown.personalCount} · Cửa hàng {breakdown.shopCount}
                  </span>
                )}
              </div>
              <ul className="flex flex-col divide-y divide-line rounded border border-line bg-paper/40">
                {breakdown.groups.slice(0, 5).map((group) => (
                  <li key={group.groupKey} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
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
      )}
    </div>
  );
}
