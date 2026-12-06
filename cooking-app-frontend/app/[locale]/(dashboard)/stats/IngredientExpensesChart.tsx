"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import { formatNumberToCurrency } from "@/lib/utils";
import { LabelList } from "recharts";
import { fetchIngredientExpense } from "@/lib/stats/api";
import { IngredientExpenseStatistics } from "@/lib/stats/types";

const getMonday = () => {
  const today = new Date();
  const day = today.getDay();
  const diff = day === 0 ? -6 : 1 - day;

  const monday = new Date(today);
  monday.setDate(today.getDate() + diff);

  return monday;
};

const formatDateInput = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function IngredientExpenseChart() {
  const [startDate, setStartDate] = useState(getMonday);
  const [endDate, setEndDate] = useState(() => {
    const monday = getMonday();
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    return sunday;
  });

  const [statistics, setStatistics] =
    useState<IngredientExpenseStatistics | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadStatistics = async () => {
      setLoading(true);
      setError(null);

      try {
        const result = await fetchIngredientExpense(
          formatDateInput(startDate),
          formatDateInput(endDate),
        );

        if (!cancelled) {
          setStatistics(result);
        }
      } catch (err) {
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
  }, [startDate, endDate]);

  const chartData = (statistics?.data ?? [])
    .map((item) => ({
      ingredientName: item.ingredientName,
      totalPrice: Number(item.totalPrice),
      totalQuantity: Number(item.totalQuantity),
    }))
    .sort((a, b) => b.totalPrice - a.totalPrice);

  return (
    <div className="rounded-xl border bg-white/10 p-6 shadow-hard-br">
      <header className="relative mx-1 flex items-center justify-center rounded-xl border border-custom-sand-dune/30 bg-custom-sand-dune/5 px-6 py-3 shadow-sm">
        <h2 className="text-lg font-semibold tracking-tight text-custom-sand-dune">
          Ingredient expenses
        </h2>
      </header>

      {/* Date selection */}
      <div className="my-4 flex flex-row items-center justify-center gap-2 text-sm text-gray-300">
        <input
          type="date"
          value={formatDateInput(startDate)}
          max={formatDateInput(endDate)}
          onChange={(e) => {
            if (!e.target.value) return;
            setStartDate(new Date(`${e.target.value}T00:00:00`));
          }}
          className="min-w-0 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-gray-300 outline-none transition focus:border-custom-sand-dune/50 focus:ring-1 focus:ring-custom-sand-dune/30"
        />

        <ArrowRight size={16} className="shrink-0 text-custom-sand-dune" />

        <input
          type="date"
          value={formatDateInput(endDate)}
          min={formatDateInput(startDate)}
          onChange={(e) => {
            if (!e.target.value) return;
            setEndDate(new Date(`${e.target.value}T00:00:00`));
          }}
          className="min-w-0 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-gray-300 outline-none transition focus:border-custom-sand-dune/50 focus:ring-1 focus:ring-custom-sand-dune/30"
        />
      </div>

      {/* Total expenses */}
      {statistics && (
        <div className="my-5 flex flex-col items-center gap-1">
          <span className="text-sm text-gray-400">Total expenses</span>

          <span className="text-2xl font-bold text-custom-sand-dune">
            {formatNumberToCurrency(Number(statistics.totalPrice))}
          </span>
        </div>
      )}

      {/* Chart */}
      {loading ? (
        <div className="flex h-64 items-center justify-center text-sm text-gray-400">
          Loading statistics...
        </div>
      ) : error ? (
        <div className="flex h-64 items-center justify-center text-sm text-red-400">
          {error}
        </div>
      ) : chartData.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-gray-400">
          No expenses found for this period.
        </div>
      ) : (
        <div
          className="w-full"
          style={{
            height: Math.max(280, chartData.length * 55),
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{
                top: 10,
                right: 25,
                left: 10,
                bottom: 10,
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
                width={105}
                stroke="rgba(255,255,255,0.3)"
                tick={{
                  fill: "#d1d5db",
                  fontSize: 12,
                }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                cursor={{
                  fill: "rgba(255,255,255,0.04)",
                }}
                contentStyle={{
                  backgroundColor: "#202b38",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "12px",
                  color: "#fff",
                  padding: "12px",
                }}
                labelStyle={{
                  color: "#d6c2a1",
                  marginBottom: "6px",
                }}
                formatter={(value) => [
                  formatNumberToCurrency(Number(value)),
                  "Total expense",
                ]}
              />

              <Bar
                dataKey="totalPrice"
                fill="currentColor"
                className="text-custom-sand-dune"
                radius={[0, 6, 6, 0]}
                barSize={25}
              >
                <LabelList
                  dataKey="totalPrice"
                  position="right"
                  formatter={(value) => formatNumberToCurrency(Number(value))}
                  fill="#d6c2a1"
                  fontSize={11}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
