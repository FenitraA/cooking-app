"use client";

import { useTranslations } from "next-intl";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  GitCompareArrows,
} from "lucide-react";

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

  // Shifts to the previous or next full calendar week (Monday - Sunday)
  const handleShiftWeek = (direction: -1 | 1) => {
    const base = new Date(comparisonStartDate);
    const dayOfWeek = base.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

    const nextStart = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate() + diffToMonday + direction * 7,
    );
    const nextEnd = new Date(
      nextStart.getFullYear(),
      nextStart.getMonth(),
      nextStart.getDate() + 6,
    );

    onComparisonStartDateChange(nextStart);
    onComparisonEndDateChange(nextEnd);
  };

  // Shifts to the previous or next full calendar month (1st - Last Day)
  const handleShiftMonth = (direction: -1 | 1) => {
    const nextStart = new Date(
      comparisonStartDate.getFullYear(),
      comparisonStartDate.getMonth() + direction,
      1,
    );
    const nextEnd = new Date(
      nextStart.getFullYear(),
      nextStart.getMonth() + 1,
      0,
    );

    onComparisonStartDateChange(nextStart);
    onComparisonEndDateChange(nextEnd);
  };

  const navBtnClass =
    "flex items-center justify-center rounded-md border border-blue-300/20 bg-blue-950/40 p-1.5 text-blue-200 transition hover:border-blue-400/60 hover:bg-blue-900/50 hover:text-white focus:border-blue-400/60 focus:outline-none";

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

          {/* Date range + Quick Navigation */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Previous Month / Previous Week */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleShiftMonth(-1)}
                title={t("dateFilters.previousMonth")}
                aria-label={t("dateFilters.previousMonth")}
                className={navBtnClass}
              >
                <ChevronsLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => handleShiftWeek(-1)}
                title={t("dateFilters.previousWeek")}
                aria-label={t("dateFilters.previousWeek")}
                className={navBtnClass}
              >
                <ChevronLeft size={14} />
              </button>
            </div>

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

            {/* Next Week / Next Month */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleShiftWeek(1)}
                title={t("dateFilters.nextWeek")}
                aria-label={t("dateFilters.nextWeek")}
                className={navBtnClass}
              >
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => handleShiftMonth(1)}
                title={t("dateFilters.nextMonth")}
                aria-label={t("dateFilters.nextMonth")}
                className={navBtnClass}
              >
                <ChevronsRight size={14} />
              </button>
            </div>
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