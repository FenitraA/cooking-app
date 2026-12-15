"use client";

import { useTranslations } from "next-intl";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import { formatDate, getMonthOptions } from "@/lib/utils";
import { DatePreset } from "@/lib/types";
import GeneralSelect from "@/components/forms/GeneralSelect";

interface ChartDateFilterBoxProps {
  startDate: Date;
  endDate: Date;
  datePreset: DatePreset;
  onPresetChange: (preset: DatePreset) => void;
  onStartDateChange: (nextStart: Date) => void;
  onEndDateChange: (nextEnd: Date) => void;
  title?: string;
  startInputId?: string;
  endInputId?: string;
  className?: string;
}

export default function ChartDateFilterBox({
  startDate,
  endDate,
  datePreset,
  onPresetChange,
  onStartDateChange,
  onEndDateChange,
  startInputId = "chart-start-date-input",
  endInputId = "chart-end-date-input",
  className = "",
}: ChartDateFilterBoxProps) {
  const t = useTranslations("Stats");
  const monthOptions = getMonthOptions();

  // Shifts to the previous or next full calendar week (Monday - Sunday)
  const handleShiftWeek = (direction: -1 | 1) => {
    const base = new Date(startDate);
    const dayOfWeek = base.getDay();
    // Adjust so Monday is day 0 (Sunday becomes 6)
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

    const nextStart = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate() + diffToMonday + direction * 7
    );
    const nextEnd = new Date(
      nextStart.getFullYear(),
      nextStart.getMonth(),
      nextStart.getDate() + 6
    );

    onPresetChange("custom" as DatePreset);
    onStartDateChange(nextStart);
    onEndDateChange(nextEnd);
  };

  // Shifts to the previous or next full calendar month (1st - Last Day)
  const handleShiftMonth = (direction: -1 | 1) => {
    const nextStart = new Date(
      startDate.getFullYear(),
      startDate.getMonth() + direction,
      1
    );
    const nextEnd = new Date(
      nextStart.getFullYear(),
      nextStart.getMonth() + 1,
      0 // Day 0 gives the last day of the target month
    );

    onPresetChange("custom" as DatePreset);
    onStartDateChange(nextStart);
    onEndDateChange(nextEnd);
  };

  const staticOptions = [
    {
      value: "thisWeek",
      label: t("dateFilters.thisWeek"),
      group: t("dateFilters.relativePeriods"),
    },
    {
      value: "lastWeek",
      label: t("dateFilters.lastWeek"),
      group: t("dateFilters.relativePeriods"),
    },
    {
      value: "last7Days",
      label: t("dateFilters.last7Days"),
      group: t("dateFilters.relativePeriods"),
    },
    {
      value: "last30Days",
      label: t("dateFilters.last30Days"),
      group: t("dateFilters.relativePeriods"),
    },
    {
      value: "lastThreeMonths",
      label: t("dateFilters.lastThreeMonths"),
      group: t("dateFilters.relativePeriods"),
    },
    {
      value: "lastSixMonths",
      label: t("dateFilters.lastSixMonths"),
      group: t("dateFilters.relativePeriods"),
    },
    {
      value: "thisMonth",
      label: t("dateFilters.thisMonth"),
      group: t("dateFilters.calendarPeriods"),
    },
    {
      value: "lastMonth",
      label: t("dateFilters.lastMonth"),
      group: t("dateFilters.calendarPeriods"),
    },
    {
      value: "thisYear",
      label: t("dateFilters.thisYear"),
      group: t("dateFilters.calendarPeriods"),
    },
    {
      value: "lastYear",
      label: t("dateFilters.lastYear"),
      group: t("dateFilters.calendarPeriods"),
    },
    ...monthOptions.map((month) => ({
      value: month.value,
      label: month.label,
      group: t("dateFilters.specificMonth"),
    })),
    {
      value: "custom",
      label: t("dateFilters.custom"),
    },
  ];

  const navBtnClass =
    "flex items-center justify-center rounded-md border border-white/10 bg-[#202b38] p-1.5 text-gray-300 transition hover:border-custom-sand-dune/50 hover:text-white focus:border-custom-sand-dune/50 focus:outline-none focus:ring-1 focus:ring-custom-sand-dune/30";

  return (
    <div
      className={`flex w-full flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 shadow-sm ${className}`}
    >
      {/* Preset selector */}
      <div className="w-full min-w-0 sm:w-auto sm:min-w-40">
        <GeneralSelect
          translationsKey="General"
          value={null}
          onSelect={() => {}}
          onClear={() => {}}
          getName={() => ""}
          fetchOptions={async () => []}
          selectedStaticValue={datePreset}
          onStaticSelect={(value) => onPresetChange(value as DatePreset)}
          staticOptions={staticOptions}
        />
      </div>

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

        {/* Start Date */}
        <label className="sr-only" htmlFor={startInputId}>
          {t("dateFilters.startDate")}
        </label>
        <input
          id={startInputId}
          type="date"
          value={formatDate(startDate)}
          max={formatDate(endDate)}
          onChange={(e) => {
            if (!e.target.value) return;
            onStartDateChange(new Date(`${e.target.value}T00:00:00`));
          }}
          className="min-w-0 rounded-md border border-white/10 bg-[#202b38] px-2 py-1.5 text-xs text-gray-200 outline-none transition focus:border-custom-sand-dune/50 focus:ring-1 focus:ring-custom-sand-dune/30"
        />

        <ArrowRight
          size={13}
          aria-hidden="true"
          className="shrink-0 text-custom-sand-dune"
        />

        {/* End Date */}
        <label className="sr-only" htmlFor={endInputId}>
          {t("dateFilters.endDate")}
        </label>
        <input
          id={endInputId}
          type="date"
          value={formatDate(endDate)}
          min={formatDate(startDate)}
          onChange={(e) => {
            if (!e.target.value) return;
            onEndDateChange(new Date(`${e.target.value}T00:00:00`));
          }}
          className="min-w-0 rounded-md border border-white/10 bg-[#202b38] px-2 py-1.5 text-xs text-gray-200 outline-none transition focus:border-custom-sand-dune/50 focus:ring-1 focus:ring-custom-sand-dune/30"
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
    </div>
  );
}