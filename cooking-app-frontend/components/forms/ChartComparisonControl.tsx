"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, GitCompareArrows } from "lucide-react";

import { formatDate } from "@/lib/utils";

interface ChartComparisonControlsProps {
  enabled: boolean;
  comparisonStartDate: Date;
  comparisonEndDate: Date;
  onCreateComparison: () => void;
  onDisableComparison: () => void;
  onMatchPreviousLength: () => void;
  onComparisonStartDateChange: (nextStart: Date) => void;
  onComparisonEndDateChange: (nextEnd: Date) => void;
  startInputId?: string;
  endInputId?: string;
  className?: string;
}

export default function ChartComparisonControls({
  enabled,
  comparisonStartDate,
  comparisonEndDate,
  onCreateComparison,
  onDisableComparison,
  onMatchPreviousLength,
  onComparisonStartDateChange,
  onComparisonEndDateChange,
  startInputId = "chart-comparison-start-date",
  endInputId = "chart-comparison-end-date",
  className = "",
}: ChartComparisonControlsProps) {
  const t = useTranslations("Stats");

  return (
    <div
      className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 transition-colors ${
        enabled
          ? "border-blue-400/30 bg-blue-500/10"
          : "border-white/10 bg-white/5"
      } ${className}`}
    >
      {/* Toggle */}
      <button
        type="button"
        onClick={enabled ? onDisableComparison : onCreateComparison}
        className={`inline-flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
          enabled
            ? "bg-blue-500/20 text-blue-200 hover:bg-blue-500/30"
            : "bg-white/5 text-gray-300 hover:bg-white/10"
        }`}
      >
        <GitCompareArrows size={14} />
        {enabled
          ? t("comparison.comparisonOn")
          : t("comparison.comparePeriods")}
      </button>

      {enabled && (
        <>
          <div className="h-5 w-px bg-blue-400/20" />

          {/* Date range */}
          <div className="flex flex-wrap items-center gap-1.5">
            <label className="sr-only" htmlFor={startInputId}>
              {t("comparison.startDate")}
            </label>

            <input
              id={startInputId}
              type="date"
              value={formatDate(comparisonStartDate)}
              max={formatDate(comparisonEndDate)}
              onChange={(e) => {
                if (!e.target.value) return;
                onComparisonStartDateChange(
                  new Date(`${e.target.value}T00:00:00`),
                );
              }}
              className="min-w-0 rounded-md border border-blue-300/20 bg-blue-950/40 px-2 py-1.5 text-xs text-blue-100 outline-none focus:border-blue-400/60"
            />

            <ArrowRight
              size={13}
              className="shrink-0 text-blue-300"
              aria-hidden="true"
            />

            <label className="sr-only" htmlFor={endInputId}>
              {t("comparison.endDate")}
            </label>

            <input
              id={endInputId}
              type="date"
              value={formatDate(comparisonEndDate)}
              min={formatDate(comparisonStartDate)}
              onChange={(e) => {
                if (!e.target.value) return;
                onComparisonEndDateChange(
                  new Date(`${e.target.value}T00:00:00`),
                );
              }}
              className="min-w-0 rounded-md border border-blue-300/20 bg-blue-950/40 px-2 py-1.5 text-xs text-blue-100 outline-none focus:border-blue-400/60"
            />
          </div>

          {/* Match previous length */}
          <button
            type="button"
            onClick={onMatchPreviousLength}
            className="rounded-md border border-blue-400/20 bg-blue-400/10 px-2 py-1.5 text-xs text-blue-200 transition hover:bg-blue-400/20"
          >
            {t("comparison.matchLength")}
          </button>
        </>
      )}
    </div>
  );
}
