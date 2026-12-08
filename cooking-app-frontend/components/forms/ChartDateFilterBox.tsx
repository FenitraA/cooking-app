
"use client";

import { ArrowRight } from "lucide-react";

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
  const monthOptions = getMonthOptions();

  const staticOptions = [
    { value: "thisWeek", label: "This week", group: "Relative periods" },
    { value: "lastWeek", label: "Last week", group: "Relative periods" },
    { value: "last7Days", label: "Last 7 days", group: "Relative periods" },
    { value: "last30Days", label: "Last 30 days", group: "Relative periods" },
    { value: "lastThreeMonths", label: "Last 3 months", group: "Relative periods" },
    { value: "lastSixMonths", label: "Last 6 months", group: "Relative periods" },

    { value: "thisMonth", label: "This month", group: "Calendar periods" },
    { value: "lastMonth", label: "Last month", group: "Calendar periods" },
    { value: "thisYear", label: "This year", group: "Calendar periods" },
    { value: "lastYear", label: "Last year", group: "Calendar periods" },

    ...monthOptions.map((month) => ({
      value: month.value,
      label: month.label,
      group: "Specific month",
    })),

    { value: "custom", label: "Custom interval" },
  ];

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
          onStaticSelect={(value) =>
            onPresetChange(value as DatePreset)
          }
          staticOptions={staticOptions}
        />
      </div>

      {/* Date range */}
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="sr-only" htmlFor={startInputId}>
          Start date
        </label>

        <input
          id={startInputId}
          type="date"
          value={formatDate(startDate)}
          max={formatDate(endDate)}
          onChange={(e) => {
            if (!e.target.value) return;
            onStartDateChange(
              new Date(`${e.target.value}T00:00:00`)
            );
          }}
          className="min-w-0 rounded-md border border-white/10 bg-[#202b38] px-2 py-1.5 text-xs text-gray-200 outline-none transition focus:border-custom-sand-dune/50 focus:ring-1 focus:ring-custom-sand-dune/30"
        />

        <ArrowRight
          size={13}
          aria-hidden="true"
          className="shrink-0 text-custom-sand-dune"
        />

        <label className="sr-only" htmlFor={endInputId}>
          End date
        </label>

        <input
          id={endInputId}
          type="date"
          value={formatDate(endDate)}
          min={formatDate(startDate)}
          onChange={(e) => {
            if (!e.target.value) return;
            onEndDateChange(
              new Date(`${e.target.value}T00:00:00`)
            );
          }}
          className="min-w-0 rounded-md border border-white/10 bg-[#202b38] px-2 py-1.5 text-xs text-gray-200 outline-none transition focus:border-custom-sand-dune/50 focus:ring-1 focus:ring-custom-sand-dune/30"
        />
      </div>
    </div>
  );
}
