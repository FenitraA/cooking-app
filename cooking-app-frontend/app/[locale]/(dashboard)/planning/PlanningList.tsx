"use client";

import { PlanningResult } from "@/lib/planning/types";
import DayPlanningCard from "./DayPlanningCard";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getErrorMessage, UnauthorizedError } from "@/lib/errors";
import {
  deletePlanningRecipe,
  fetchPlanning,
  fetchPlanningByDate,
} from "@/lib/planning/api";
import {
  formatDate,
  formatNumber,
  formatNumberToCurrency,
  getWeekRange,
} from "@/lib/utils";
import {
  ArrowLeftFromLine,
  ArrowRight,
  ArrowRightFromLine,
  Beef,
  X,
} from "lucide-react";
import { Modal, ModalBody } from "flowbite-react";
import PlanningDetails from "./PlanningDetails";
import ConfirmationModal from "@/components/forms/ConfirmationModal";

const DAY_COLORS = [
  "bg-red-500/20",
  "bg-orange-500/20",
  "bg-yellow-500/20",
  "bg-green-500/20",
  "bg-cyan-500/20",
  "bg-blue-500/20",
  "bg-purple-500/20",
];

export default function PlanningList({
  refreshKey,
  onRefresh,
}: {
  refreshKey: number;
  onRefresh: () => void;
}) {
  const router = useRouter();
  const translations = useTranslations("Planning");
  const generalTranslations = useTranslations("General");

  const triggerRefresh = () => onRefresh();

  const [loading, setLoading] = useState(true);
  const [planning, setPlanning] = useState<PlanningResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [planningIdToDelete, setPlanningIdToDelete] = useState("");

  const [openEditModal, setOpenEditModal] = useState(false);
  const [selectedPlanningRecipeId, setSelectedPlanningRecipeId] = useState("");

  const [openIngredientsModal, setOpenIngredientsModal] = useState(false);

  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    const day = today.getDay();
    const diff = day === 0 ? -6 : 1 - day;

    const monday = new Date(today);
    monday.setDate(today.getDate() + diff);

    return monday;
  });

  const [endDate, setEndDate] = useState(() => {
    const today = new Date();
    const day = today.getDay();
    const diff = day === 0 ? -6 : 1 - day;

    const monday = new Date(today);
    monday.setDate(today.getDate() + diff);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    return sunday;
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const startDateString = startDate.toISOString().split("T")[0];
        const endDateString = endDate.toISOString().split("T")[0];

        const data: PlanningResult = await fetchPlanningByDate(
          startDateString,
          endDateString,
        );

        if (!cancelled) {
          setPlanning(data);
        }
      } catch (e: unknown) {
        if (cancelled) return;

        if (e instanceof UnauthorizedError) {
          router.replace("/login");
          return;
        }

        setError(getErrorMessage(e));
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [router, startDate, endDate, refreshKey]);

  function goToNextWeek() {
    setStartDate((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + 7);
      return next;
    });

    setEndDate((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + 7);
      return next;
    });
  }

  function goToPreviousWeek() {
    setStartDate((current) => {
      const previous = new Date(current);
      previous.setDate(previous.getDate() - 7);
      return previous;
    });

    setEndDate((current) => {
      const previous = new Date(current);
      previous.setDate(previous.getDate() - 7);
      return previous;
    });
  }
  function goToCurrentWeek() {
    const today = new Date();
    const day = today.getDay();
    const diff = day === 0 ? -6 : 1 - day;

    const monday = new Date(today);
    monday.setDate(today.getDate() + diff);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    setStartDate(monday);
    setEndDate(sunday);
  }

  function handleDeleteClick(planningRecipeId: string) {
    setOpenDeleteModal(true);
    setPlanningIdToDelete(planningRecipeId);
  }
  function handleEditClick(stockId: string) {
    setOpenEditModal(true);
    setSelectedPlanningRecipeId(stockId);
  }

  async function handleDeletePlanningRecipe() {
    setDeleteLoading(true);
    try {
      await deletePlanningRecipe({ planningRecipeId: planningIdToDelete });
      triggerRefresh();
    } finally {
      setDeleteLoading(false);
      setOpenDeleteModal(false);
    }
  }
  return (
    <div className="rounded-xl border bg-white/10 p-6 shadow-hard-br">
      <header className="relative mx-1 flex items-center justify-center rounded-xl border border-custom-sand-dune/30 bg-custom-sand-dune/5 px-6 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-custom-sand-dune">
            {translations("title")}
          </h1>
        </div>
      </header>
      <div className="flex flex-row gap-2 justify-center items-center my-4 text-sm text-gray-300">
        <input
          type="date"
          value={startDate.toISOString().split("T")[0]}
          onChange={(e) => {
            if (!e.target.value) return;

            const newStart = new Date(`${e.target.value}T00:00:00`);

            if (newStart > endDate) {
              setError("Start date cannot be after end date");
              return;
            }

            setError(null);
            setStartDate(newStart);
          }}
          className="rounded-lg border border-white/10 bg-white/10 px-4 py-2 text-gray-300 outline-none transition focus:border-custom-sand-dune/50 focus:ring-1 focus:ring-custom-sand-dune/30"
        />

        <ArrowRight size={16} className="text-custom-sand-dune" />

        <input
          type="date"
          value={endDate.toISOString().split("T")[0]}
          onChange={(e) => {
            if (!e.target.value) return;

            const newEnd = new Date(`${e.target.value}T00:00:00`);

            if (newEnd < startDate) {
              setError("End date cannot be before start date");
              return;
            }

            setError(null);
            setEndDate(newEnd);
          }}
          className="rounded-lg border border-white/10 bg-white/10 px-4 py-2 text-gray-300 outline-none transition focus:border-custom-sand-dune/50 focus:ring-1 focus:ring-custom-sand-dune/30"
        />
      </div>

      {error && (
        <div className="rounded-lg bg-white/10 px-3 py-2 mb-4 text-sm text-red-500">
          {error}
        </div>
      )}
      <div className="flex flex-row justify-center items-center gap-6 mb-5 w-full sm:w-1/3 mx-auto">
        <span className="font-semibold text-lg text-custom-money-green border-b border-custom-money-green">
          Total :{" "}
          {formatNumberToCurrency(planning?.totalEstimatedCostPrice || "0")}
        </span>
        <span className="flex justify-center items-center border border-white/20 rounded p-2">
          <Beef
            size={20}
            className="text-gray-300 hover:text-gray-100 cursor-pointer"
            onClick={() => {
              setOpenIngredientsModal(true);
            }}
          />
        </span>
      </div>
      <div className="overflow-y-auto relative h-[60vh] lg:min-h-130 sm:px-5 pb-5 border-t-2 pt-2 border-white/20">
        {loading && (
          <div className="sticky min-h-full inset-0 z-10 flex items-center justify-center rounded-xl bg-black/40 backdrop-blur-sm">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-300 border-t-gray-800" />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {planning?.planningRepartitions.map((day, index) => (
            <DayPlanningCard
              key={day.planningGroupDate}
              day={day.dayName}
              date={day.planningGroupDate}
              totalPrice={day.estimatedCostPrice}
              planningRecipes={day.planningRecipes}
              colorClass={DAY_COLORS[index % DAY_COLORS.length]}
              onDeleteClick={handleDeleteClick}
              onEdit={handleEditClick}
            />
          ))}
        </div>
      </div>

      <div>
        <div className="mt-4 flex flex-wrap justify-center items-center gap-3">
          <button
            type="button"
            onClick={goToPreviousWeek}
            className="flex flex-row items-center gap-3 px-4 py-2 text-gray-300 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 cursor-pointer"
          >
            <ArrowLeftFromLine size={16} />{" "}
            <span className="hidden sm:inline">
              {generalTranslations("actions.previous")}
            </span>
          </button>

          <button
            type="button"
            onClick={goToCurrentWeek}
            className="px-4 py-2 rounded-lg bg-custom-sand-dune/20 border border-custom-sand-dune/40 text-custom-sand-dune hover:bg-custom-sand-dune/30 cursor-pointer"
          >
            {generalTranslations("actions.thisWeek")}
          </button>

          <button
            type="button"
            onClick={goToNextWeek}
            className="flex flex-row items-center gap-3 px-4 py-2 text-gray-300 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 cursor-pointer"
          >
            <span className="hidden sm:inline">
              {generalTranslations("actions.next")}
            </span>{" "}
            <ArrowRightFromLine size={16} />
          </button>
        </div>
      </div>
      <ConfirmationModal
        open={openDeleteModal}
        title={generalTranslations("deleteConfirmationTitle")}
        message={generalTranslations("deleteConfirmationMessage")}
        confirmLabel={generalTranslations("actions.delete")}
        loadingLabel={generalTranslations("deleting")}
        variant="danger"
        onCancel={() => setOpenDeleteModal(false)}
        onConfirm={handleDeletePlanningRecipe}
        loading={deleteLoading}
      />
      <Modal
        size="7xl"
        show={openEditModal}
        onClose={() => setOpenEditModal(false)}
      >
        <ModalBody className="bg-custom-dark-blue border border-custom-sand-dune">
          <div className="flex text-xl text-custom-sand-dune flex-row justify-between w-full mb-3 pb-3 border-b border-custom-sand-dune">
            <h2>{translations("editTitle")}</h2>
            <button
              className="flex justify-center items-center cursor-pointer h-6 w-6 border border-custom-sand-dune rounded-full text-custom-sand-dune hover:bg-custom-sand-dune/20"
              onClick={() => setOpenEditModal(false)}
              aria-label={generalTranslations("actions.select")}
            >
              <X size={16} />
            </button>
          </div>

          <div className="space-y-6">
            <PlanningDetails
              planningRecipeId={selectedPlanningRecipeId}
              onUpdated={triggerRefresh}
            />
          </div>
        </ModalBody>
      </Modal>
      <Modal
        size="2xl"
        show={openIngredientsModal}
        onClose={() => setOpenIngredientsModal(false)}
      >
        <ModalBody className="bg-custom-dark-blue border border-custom-sand-dune">
          <div className="flex text-xl text-custom-sand-dune flex-row justify-between w-full mb-3 pb-3 border-b border-custom-sand-dune">
            <h2>{translations("ingredientsList")}</h2>
            <button
              className="flex justify-center items-center cursor-pointer h-6 w-6 border border-custom-sand-dune rounded-full text-custom-sand-dune hover:bg-custom-sand-dune/20"
              onClick={() => setOpenIngredientsModal(false)}
              aria-label={generalTranslations("actions.select")}
            >
              <X size={16} />
            </button>
          </div>

          <div className="mt-3 space-y-2 pt-4 border-t border-white/20 pb-6 flex flex-col max-h-[40vh] overflow-auto">
            {planning?.ingredientsToBuy.map((item) => (
              <div
                key={item.ingredientName}
                className={`
                  group relative rounded-xl border px-3 py-2.5
                  transition-all duration-200
                  border-white/10 bg-white/5 hover:border-l-4 hover:border-l-custom-sand-dune hover:bg-white/8
                `}
              >
                <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-5">
                  <div className="flex pl-5 items-center gap-2.5 min-w-0 lg:flex-1">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm text-gray-100 truncate">
                        {item.ingredientName}
                      </h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 lg:gap-5 lg:w-auto lg:flex lg:items-center">
                    {/* Price Group */}
                    <div className="min-w-0">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-1">
                        {generalTranslations("labels.unitPrice")}
                      </p>

                      <p className="font-semibold text-xs text-custom-money-green truncate">
                        {formatNumberToCurrency(item.estimatedCostPerUnit)}
                      </p>
                    </div>
                    {/* Quantity Group */}
                    <div className="min-w-0 lg:w-28">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-1">
                        {generalTranslations("labels.quantity")}
                      </p>

                      <p className="font-semibold text-xs text-gray-200 truncate">
                        {formatNumber(item.recipeIngredientBase.quantity)}{" "}
                        {item.ingredientUnit ??
                          generalTranslations("unitPiece")}
                      </p>
                    </div>
                    {/* Total */}
                    <div className="min-w-0 lg:w-32">
                      <p className="text-[9px] uppercase tracking-wider text-gray-500 mb-1">
                        {generalTranslations("labels.total")}
                      </p>

                      <p className="font-bold text-sm text-custom-money-green truncate">
                        {formatNumberToCurrency(
                          Number(item.recipeIngredientBase.quantity) *
                            Number(item.estimatedCostPerUnit),
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ModalBody>
      </Modal>
    </div>
  );
}
