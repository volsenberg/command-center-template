import { Card, Chip, Separator } from "@heroui/react";
import { ChartLineData02Icon } from "@hugeicons/core-free-icons";
import { BarChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from "echarts/components";
import * as echarts from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { useEffect, useRef, useState } from "react";
import { AppIcon } from "@/core/components/AppIcon";
import { useTheme } from "@/core/theme-context";
import {
  formatCurrencyCompact,
  getStatusFromActualPct,
  PROGRAM_STATUS_META,
} from "../data/category-meta";
import type { ProgramYearComparison } from "../types";

echarts.use([
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  CanvasRenderer,
]);

function formatAxisCurrency(value: number): string {
  if (value === 0) return "0";
  const abs = Math.abs(value);
  if (abs >= 1e9) return `$${(value / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (abs >= 1e6) return `$${(value / 1e6).toFixed(0)}M`;
  if (abs >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${Math.round(value)}`;
}

interface YearComparisonChartProps {
  items: ProgramYearComparison[];
  activeYear: string;
}

export function YearComparisonChart({
  items,
  activeYear,
}: YearComparisonChartProps) {
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  useEffect(() => {
    const el = chartContainerRef.current;
    if (!el || items.length < 2) return;

    const chart =
      echarts.getInstanceByDom(el) ??
      echarts.init(el, undefined, { renderer: "canvas" });
    chartInstanceRef.current = chart;

    const textColor = isDark ? "#a1a1aa" : "#52525b";
    const strongTextColor = isDark ? "#f4f4f5" : "#18181b";
    const splitLineColor = isDark
      ? "rgba(255, 255, 255, 0.08)"
      : "rgba(24, 24, 27, 0.08)";

    const categories = items.map((row) =>
      row.year === activeYear ? `FY ${row.year} (Active)` : `FY ${row.year}`,
    );

    chart.setOption({
      animationDuration: 450,
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        showContent: false,
      },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: textColor, fontSize: 10 },
      },
      grid: { top: 28, right: 8, bottom: 24, left: 48 },
      xAxis: {
        type: "category",
        data: categories,
        axisLine: { lineStyle: { color: splitLineColor } },
        axisTick: { show: false },
        axisLabel: { color: strongTextColor, fontSize: 10, fontWeight: 600 },
      },
      yAxis: {
        type: "value",
        splitNumber: 3,
        axisLabel: {
          color: textColor,
          fontSize: 10,
          formatter: (val: number) => formatAxisCurrency(val),
        },
        splitLine: { lineStyle: { color: splitLineColor, type: "dashed" } },
      },
      series: [
        {
          name: "Budget",
          type: "bar",
          barMaxWidth: 26,
          barGap: "20%",
          itemStyle: {
            color: isDark ? "#60a5fa" : "#3b82f6",
            borderRadius: [6, 6, 0, 0],
          },
          data: items.map((row) => Math.max(row.budgetAmount, 0)),
        },
        {
          name: "Actual",
          type: "bar",
          barMaxWidth: 26,
          itemStyle: {
            color: isDark ? "#2dd4bf" : "#14b8a6",
            borderRadius: [6, 6, 0, 0],
          },
          data: items.map((row) => Math.max(row.actualAmount, 0)),
        },
      ],
    });

    const handleAxisPointer = (event: unknown) => {
      const axesInfo = (event as { axesInfo?: Array<{ value?: number }> })
        ?.axesInfo;
      const idx = axesInfo?.[0]?.value;
      if (typeof idx === "number" && idx >= 0 && idx < items.length) {
        setHoveredIndex(idx);
      }
    };
    const handleGlobalOut = () => setHoveredIndex(null);

    chart.on("updateAxisPointer", handleAxisPointer);
    chart.on("globalout", handleGlobalOut);

    const observer = new ResizeObserver(() => {
      chart.resize();
    });
    observer.observe(el);

    return () => {
      chart.off("updateAxisPointer", handleAxisPointer);
      chart.off("globalout", handleGlobalOut);
      observer.disconnect();
    };
  }, [items, activeYear, isDark]);

  useEffect(() => {
    return () => {
      chartInstanceRef.current?.dispose();
      chartInstanceRef.current = null;
    };
  }, []);

  if (items.length < 2) return null;

  const first = items[0];
  const last = items[items.length - 1];
  const budgetDelta =
    first.budgetAmount > 0
      ? Number(
          (
            ((last.budgetAmount - first.budgetAmount) / first.budgetAmount) *
            100
          ).toFixed(1),
        )
      : null;

  return (
    <div className="rounded-2xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3.5 shadow-2xs space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
          <AppIcon icon={ChartLineData02Icon} size={13} className="text-accent" />
          YoY Comparison ({first.year} vs {last.year})
        </span>
        {budgetDelta !== null && (
          <span
            className={
              budgetDelta >= 0
                ? "rounded-md bg-blue-500/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-blue-700 dark:text-blue-400"
                : "rounded-md bg-amber-500/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-400"
            }
          >
            Budget {budgetDelta >= 0 ? "+" : ""}
            {budgetDelta}%
          </span>
        )}
      </div>

      <div className="relative" onPointerLeave={() => setHoveredIndex(null)}>
        <div ref={chartContainerRef} className="h-[175px] w-full" />

        {hoveredIndex !== null &&
          items[hoveredIndex] &&
          (() => {
            const hoveredRow = items[hoveredIndex];
            const hoveredStatus =
              PROGRAM_STATUS_META[
                getStatusFromActualPct(hoveredRow.actualPct)
              ];
            const alignRight = hoveredIndex === 0;
            return (
              <Card
                className={`pointer-events-none absolute top-6 z-20 w-[178px] gap-1.5 rounded-xl border border-separator/80 bg-white/95 dark:bg-zinc-900/95 p-2.5 shadow-lg backdrop-blur-md ${
                  alignRight ? "right-1" : "left-9"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[11px] font-bold text-foreground">
                    FY {hoveredRow.year}
                  </span>
                  {hoveredRow.year === activeYear && (
                    <Chip
                      size="sm"
                      variant="soft"
                      color="accent"
                      className="h-4 px-1.5 text-[9px] font-semibold"
                    >
                      Active
                    </Chip>
                  )}
                </div>

                <div className="space-y-1 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-muted">
                      <span className="h-2 w-2 rounded-xs bg-blue-500 dark:bg-blue-400" />
                      Budget
                    </span>
                    <span className="font-mono font-semibold text-foreground tabular-nums">
                      {formatCurrencyCompact(hoveredRow.budgetAmount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-muted">
                      <span className="h-2 w-2 rounded-xs bg-teal-500 dark:bg-teal-400" />
                      Actual
                    </span>
                    <span className="font-mono font-semibold text-foreground tabular-nums">
                      {formatCurrencyCompact(hoveredRow.actualAmount)}
                    </span>
                  </div>
                </div>

                <Separator className="my-0.5" />

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-muted">Execution</span>
                  <Chip
                    size="sm"
                    variant="soft"
                    color={hoveredStatus.chipColor}
                    className="h-4.5 px-1.5 font-mono text-[10px] font-bold tabular-nums"
                  >
                    {hoveredRow.actualPct.toFixed(1)}%
                  </Chip>
                </div>
              </Card>
            );
          })()}
      </div>

      <div className="grid grid-cols-2 gap-2 pt-0.5">
        {items.map((row) => {
          const isCurrent = row.year === activeYear;
          const st = PROGRAM_STATUS_META[getStatusFromActualPct(row.actualPct)];
          return (
            <div
              key={row.year}
              className={
                isCurrent
                  ? "flex items-center justify-between rounded-xl border border-accent/40 bg-accent/[0.04] px-2.5 py-1.5"
                  : "flex items-center justify-between rounded-xl border border-separator/60 bg-background/50 px-2.5 py-1.5"
              }
            >
              <span className="font-mono text-[10px] font-bold text-foreground">
                FY {row.year}
              </span>
              <Chip
                size="sm"
                variant="soft"
                color={st.chipColor}
                className="h-5 px-1.5 font-mono text-[10px] font-bold tabular-nums"
              >
                {row.actualPct.toFixed(1)}%
              </Chip>
            </div>
          );
        })}
      </div>
    </div>
  );
}
