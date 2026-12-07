"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from "recharts";

import {
  formatDate,
  formatNumberToCurrency,
  getDateRange,
  getMonthOptions,
} from "@/lib/utils";
import { fetchIngredientExpense } from "@/lib/stats/api";
import { IngredientExpenseStatistics } from "@/lib/stats/types";
import { DatePreset } from "@/lib/types";

const DAY_MS = 1000 * 60 * 60 * 24;

function getPreviousPeriodRange(start: Date, end: Date) {
  const diffDays = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1,
  );

  const prevEnd = new Date(start);
  prevEnd.setDate(prevEnd.getDate() - 1);

  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - (diffDays - 1));

  return { start: prevStart, end: prevEnd };
}

function formatDelta(current: number, baseline: number) {
  const diff = current - baseline;
  const pct = baseline > 0 ? (diff / baseline) * 100 : null;

  return {
    diff,
    pct,
    direction: diff > 0 ? "up" : diff < 0 ? "down" : "flat",
  } as const;
}

export default function IngredientExpenseChart() {
  const initialRange = getDateRange("thisWeek");
  const initialPrev = getPreviousPeriodRange(
    initialRange.start,
    initialRange.end,
  );

  const [startDate, setStartDate] = useState<Date>(() => initialRange.start);
  const [endDate, setEndDate] = useState<Date>(() => initialRange.end);
  const [datePreset, setDatePreset] = useState<DatePreset>("thisWeek");

  const [comparisonEnabled, setComparisonEnabled] = useState(false);
  const [comparisonTouched, setComparisonTouched] = useState(false);
  const [comparisonStartDate, setComparisonStartDate] = useState<Date>(
    () => initialPrev.start,
  );
  const [comparisonEndDate, setComparisonEndDate] = useState<Date>(
    () => initialPrev.end,
  );
  const monthOptions = getMonthOptions();
  const [statistics, setStatistics] =
    useState<IngredientExpenseStatistics | null>(null);
  const [comparisonStatistics, setComparisonStatistics] =
    useState<IngredientExpenseStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const syncComparisonToPrevious = (nextStart: Date, nextEnd: Date) => {
    const prev = getPreviousPeriodRange(nextStart, nextEnd);
    setComparisonStartDate(prev.start);
    setComparisonEndDate(prev.end);
  };

  const handlePresetChange = (preset: DatePreset) => {
    setDatePreset(preset);
    if (preset === "custom") return;

    const range = getDateRange(preset);
    setStartDate(range.start);
    setEndDate(range.end);

    if (!comparisonTouched) {
      syncComparisonToPrevious(range.start, range.end);
    }
  };

  const handleToggleComparison = () => {
    setComparisonEnabled((prev) => {
      const next = !prev;
      if (next && !comparisonTouched) {
        syncComparisonToPrevious(startDate, endDate);
      }
      return next;
    });
  };

  useEffect(() => {
    let cancelled = false;

    const loadStatistics = async () => {
      setLoading(true);
      setError(null);

      try {
        const [result, comparisonResult] = await Promise.all([
          fetchIngredientExpense(formatDate(startDate), formatDate(endDate)),
          comparisonEnabled
            ? fetchIngredientExpense(
                formatDate(comparisonStartDate),
                formatDate(comparisonEndDate),
              )
            : Promise.resolve(null),
        ]);

        if (!cancelled) {
          setStatistics(result);
          setComparisonStatistics(comparisonResult);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load ingredient expenses.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadStatistics();
    return () => {
      cancelled = true;
    };
  }, [
    startDate,
    endDate,
    comparisonEnabled,
    comparisonStartDate,
    comparisonEndDate,
  ]);

  const totalCurrent = Number(statistics?.totalPrice ?? 0);
  const totalComparison = Number(comparisonStatistics?.totalPrice ?? 0);
  const summaryDelta = useMemo(
    () => formatDelta(totalCurrent, totalComparison),
    [totalCurrent, totalComparison],
  );

  const chartData = useMemo(() => {
    const primaryData = statistics?.data ?? [];
    const secondaryData = comparisonStatistics?.data ?? [];

    const dataMap = new Map<
      string,
      {
        ingredientName: string;
        totalPrice: number;
        comparisonPrice: number;
      }
    >();

    for (const item of primaryData) {
      dataMap.set(item.ingredientName, {
        ingredientName: item.ingredientName,
        totalPrice: Number(item.totalPrice),
        comparisonPrice: 0,
      });
    }

    for (const item of secondaryData) {
      const existing = dataMap.get(item.ingredientName);
      if (existing) {
        existing.comparisonPrice = Number(item.totalPrice);
      } else {
        dataMap.set(item.ingredientName, {
          ingredientName: item.ingredientName,
          totalPrice: 0,
          comparisonPrice: Number(item.totalPrice),
        });
      }
    }

    return Array.from(dataMap.values()).sort(
      (a, b) =>
        b.totalPrice + b.comparisonPrice - (a.totalPrice + a.comparisonPrice),
    );
  }, [statistics, comparisonStatistics]);

  return (
    <section
      aria-label="Ingredient expenses"
      className="rounded-xl border bg-white/10 p-6 shadow-hard-br"
    >
      <header className="relative mx-1 flex flex-col items-center justify-center rounded-xl border border-custom-sand-dune/30 bg-custom-sand-dune/5 px-6 py-3 shadow-sm">
        <h2 className="text-lg font-semibold tracking-tight text-custom-sand-dune">
          Ingredient expenses
        </h2>
        <p className="text-xs text-gray-400">
          {formatDate(startDate)} – {formatDate(endDate)}
        </p>
      </header>

      {/* Date selection */}
      <div className="my-4 space-y-3">
        {/* Date presets */}
        <div className="my-4 flex justify-center">
          <select
            value={datePreset}
            onChange={(e) => handlePresetChange(e.target.value as DatePreset)}
            className="
      w-full max-w-xs rounded-lg
      border border-white/10
      bg-[#202b38] px-4 py-2.5
      text-sm text-gray-200
      outline-none transition
      focus:border-custom-sand-dune/50
      focus:ring-1 focus:ring-custom-sand-dune/30
    "
          >
            <optgroup label="Relative periods">
              <option value="thisWeek">This week</option>
              <option value="lastWeek">Last week</option>
              <option value="last7Days">Last 7 days</option>
              <option value="last30Days">Last 30 days</option>
              <option value="lastThreeMonths">Last 3 months</option>
              <option value="lastSixMonths">Last 6 months</option>
            </optgroup>

            <optgroup label="Calendar periods">
              <option value="thisMonth">This month</option>
              <option value="lastMonth">Last month</option>
              <option value="thisYear">This year</option>
              <option value="lastYear">Last year</option>
            </optgroup>

            <optgroup label="Specific month">
              {monthOptions.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </optgroup>

            <option value="custom">Custom interval</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-gray-300">
          <label className="sr-only" htmlFor="start-date-input">
            Start date
          </label>
          <input
            id="start-date-input"
            type="date"
            value={formatDate(startDate)}
            max={formatDate(endDate)}
            onChange={(e) => {
              if (!e.target.value) return;
              const nextStart = new Date(`${e.target.value}T00:00:00`);
              setStartDate(nextStart);
              setDatePreset("custom");
              if (!comparisonTouched) {
                syncComparisonToPrevious(nextStart, endDate);
              }
            }}
            className="min-w-0 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-gray-300 outline-none transition focus:border-custom-sand-dune/50 focus:ring-1 focus:ring-custom-sand-dune/30"
          />

          <ArrowRight
            size={16}
            aria-hidden="true"
            className="shrink-0 text-custom-sand-dune"
          />

          <label className="sr-only" htmlFor="end-date-input">
            End date
          </label>
          <input
            id="end-date-input"
            type="date"
            value={formatDate(endDate)}
            min={formatDate(startDate)}
            onChange={(e) => {
              if (!e.target.value) return;
              const nextEnd = new Date(`${e.target.value}T00:00:00`);
              setEndDate(nextEnd);
              setDatePreset("custom");
              if (!comparisonTouched) {
                syncComparisonToPrevious(startDate, nextEnd);
              }
            }}
            className="min-w-0 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-gray-300 outline-none transition focus:border-custom-sand-dune/50 focus:ring-1 focus:ring-custom-sand-dune/30"
          />
        </div>
      </div>

      {/* Comparison toggle */}
      <div className="my-4 flex justify-center">
        <button
          type="button"
          aria-pressed={comparisonEnabled}
          onClick={handleToggleComparison}
          className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-200 ${
            comparisonEnabled
              ? "border-custom-sand-dune/50 bg-custom-sand-dune/10 text-custom-sand-dune"
              : "border-white/10 bg-white/5 text-gray-400 hover:text-gray-200"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              comparisonEnabled ? "bg-custom-sand-dune" : "bg-gray-500"
            }`}
          />
          {comparisonEnabled
            ? "Comparison enabled"
            : "Compare with another period"}
        </button>
      </div>

      {/* Comparison date selection */}
      {comparisonEnabled && (
        <div className="mb-5 rounded-xl border border-blue-400/20 bg-blue-400/5 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-center gap-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-400" />
              <span className="text-sm font-medium text-blue-300">
                Comparison period
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setComparisonTouched(false);
                syncComparisonToPrevious(startDate, endDate);
              }}
              className="rounded-md border border-blue-400/30 bg-blue-400/10 px-2.5 py-1 text-xs text-blue-200 transition hover:bg-blue-400/20"
            >
              Match previous length
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <label className="sr-only" htmlFor="comparison-start-date">
              Comparison start date
            </label>
            <input
              id="comparison-start-date"
              type="date"
              value={formatDate(comparisonStartDate)}
              max={formatDate(comparisonEndDate)}
              onChange={(e) => {
                if (!e.target.value) return;
                setComparisonTouched(true);
                setComparisonStartDate(new Date(`${e.target.value}T00:00:00`));
              }}
              className="min-w-0 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-gray-300 outline-none focus:border-blue-400/50"
            />

            <ArrowRight
              size={16}
              aria-hidden="true"
              className="shrink-0 text-blue-400"
            />

            <label className="sr-only" htmlFor="comparison-end-date">
              Comparison end date
            </label>
            <input
              id="comparison-end-date"
              type="date"
              value={formatDate(comparisonEndDate)}
              min={formatDate(comparisonStartDate)}
              onChange={(e) => {
                if (!e.target.value) return;
                setComparisonTouched(true);
                setComparisonEndDate(new Date(`${e.target.value}T00:00:00`));
              }}
              className="min-w-0 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-gray-300 outline-none focus:border-blue-400/50"
            />
          </div>
        </div>
      )}

      {/* Summary */}
      {statistics && !loading && !error && (
        <div className="my-5 flex flex-col items-center gap-1.5 text-center">
          <span className="text-xs uppercase tracking-wider text-gray-400">
            Total expenses
          </span>

          <span className="text-2xl font-bold text-custom-sand-dune">
            {formatNumberToCurrency(totalCurrent)}
          </span>

          {comparisonEnabled && comparisonStatistics && (
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-blue-300">
                vs. {formatNumberToCurrency(totalComparison)}
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                  summaryDelta.direction === "up"
                    ? "bg-amber-400/15 text-amber-300"
                    : summaryDelta.direction === "down"
                      ? "bg-emerald-400/15 text-emerald-300"
                      : "bg-white/10 text-gray-300"
                }`}
              >
                {summaryDelta.direction === "up" && (
                  <ArrowUpRight size={13} aria-hidden="true" />
                )}
                {summaryDelta.direction === "down" && (
                  <ArrowDownRight size={13} aria-hidden="true" />
                )}
                {summaryDelta.direction === "flat" && (
                  <Minus size={13} aria-hidden="true" />
                )}
                {summaryDelta.diff >= 0 ? "+" : ""}
                {formatNumberToCurrency(summaryDelta.diff)}
                {summaryDelta.pct !== null &&
                  ` (${summaryDelta.pct >= 0 ? "+" : ""}${summaryDelta.pct.toFixed(1)}%)`}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Legend above chart when comparing */}
      {comparisonEnabled && !loading && !error && chartData.length > 0 && (
        <div className="mb-3 flex justify-center gap-5 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#d6c2a1]" />
            <span className="text-gray-300">Current period</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#60a5fa]" />
            <span className="text-gray-300">Comparison period</span>
          </div>
        </div>
      )}

      {/* Chart */}
      {loading ? (
        <div className="space-y-3 py-4" aria-busy="true">
          {[80, 62, 48, 35].map((widthPct, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <div className="h-4 w-24 animate-pulse rounded bg-white/10" />
              <div
                className="h-6 animate-pulse rounded-r-md bg-white/10"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
          <p className="text-sm text-red-400">{error}</p>
          <button
            type="button"
            onClick={() => handlePresetChange(datePreset)}
            className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-gray-200 hover:bg-white/15"
          >
            Try again
          </button>
        </div>
      ) : chartData.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-gray-300">
            No expenses found for this period.
          </p>
          {datePreset !== "thisMonth" && (
            <button
              type="button"
              onClick={() => handlePresetChange("thisMonth")}
              className="text-xs text-custom-sand-dune underline underline-offset-4 hover:opacity-80"
            >
              View this month instead
            </button>
          )}
        </div>
      ) : (
        <div
          className="w-full"
          style={{
            height: Math.max(
              280,
              chartData.length * (comparisonEnabled ? 64 : 52),
            ),
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{
                top: 8,
                right: 72,
                left: 8,
                bottom: 8,
              }}
            >
              <CartesianGrid
                stroke="rgba(255,255,255,0.08)"
                horizontal={false}
              />

              <XAxis
                type="number"
                tickFormatter={formatNumberToCurrency}
                stroke="rgba(255,255,255,0.3)"
                tick={{ fill: "#9ca3af", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                type="category"
                dataKey="ingredientName"
                width={125}
                stroke="rgba(255,255,255,0.3)"
                tick={{
                  fill: "#d1d5db",
                  fontSize: 12,
                }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as {
                    ingredientName: string;
                    totalPrice: number;
                    comparisonPrice: number;
                  };
                  const share =
                    totalCurrent > 0
                      ? ((row.totalPrice / totalCurrent) * 100).toFixed(1)
                      : null;

                  return (
                    <div className="rounded-xl border border-white/15 bg-[#202b38] p-3 text-xs text-white shadow-lg">
                      <p className="mb-1.5 font-semibold text-[#d6c2a1]">
                        {label}
                      </p>
                      <p className="flex justify-between gap-4">
                        <span className="text-gray-300">Current period:</span>
                        <span className="font-medium">
                          {formatNumberToCurrency(row.totalPrice)}
                          {share ? ` (${share}%)` : ""}
                        </span>
                      </p>
                      {comparisonEnabled && (
                        <p className="mt-1 flex justify-between gap-4">
                          <span className="text-blue-300">Comparison:</span>
                          <span className="font-medium text-blue-200">
                            {formatNumberToCurrency(row.comparisonPrice)}
                          </span>
                        </p>
                      )}
                    </div>
                  );
                }}
              />

              <Bar
                dataKey="totalPrice"
                name="Current period"
                fill="#d6c2a1"
                radius={[0, 6, 6, 0]}
                barSize={comparisonEnabled ? 12 : 22}
              >
                {!comparisonEnabled && (
                  <LabelList
                    dataKey="totalPrice"
                    position="right"
                    formatter={(val) => formatNumberToCurrency(Number(val))}
                    style={{ fill: "#d1d5db", fontSize: 11 }}
                  />
                )}
              </Bar>

              {comparisonEnabled && (
                <Bar
                  dataKey="comparisonPrice"
                  name="Comparison period"
                  fill="#60a5fa"
                  radius={[0, 6, 6, 0]}
                  barSize={12}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
