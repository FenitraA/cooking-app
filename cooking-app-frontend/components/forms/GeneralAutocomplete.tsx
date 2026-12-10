"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { SquareX, RotateCw, Check, Search } from "lucide-react";

import { UnauthorizedError } from "@/lib/errors";

type Props<T> = {
  translationsKey: string; // for the label and placeholder
  showShadow?: boolean;

  label?: string;
  value: T | null;
  onSelect: (item: T) => void;
  onClear: () => void;

  getName: (item: T) => string;
  fetchOptions: (query: string, signal?: AbortSignal) => Promise<T[]>;

  placeholder?: string;
  className?: string;

  error?: string;
};

export default function GeneralAutocomplete<T>({
  translationsKey = "",
  showShadow = false,
  label,
  value,
  onSelect,
  onClear,
  getName,
  fetchOptions,
  className,
  error,
}: Props<T>) {
  const router = useRouter();
  const t = useTranslations(translationsKey);
  const gt = useTranslations("General");

  const [query, setQuery] = useState(value ? getName(value) : "");
  const [options, setOptions] = useState<T[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [openUpward, setOpenUpward] = useState(false);

  const boxRef = useRef<HTMLDivElement | null>(null);
  const clearedForSelectionRef = useRef(false);

  // AbortController for the latest in-flight request
  const abortRef = useRef<AbortController | null>(null);
  // Track mount status to avoid state updates after unmount
  const mountedRef = useRef(true);

  const handleOpen = () => {
    if (boxRef.current) {
      const rect = boxRef.current.getBoundingClientRect();

      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;

      setOpenUpward(spaceBelow < 300 && spaceAbove > spaceBelow);
    }

    setOpen(true);
  };
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    setQuery(value ? getName(value) : "");
  }, [value, getName]);

  // Close dropdown on outside click
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (!boxRef.current) return;
      if (!boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function loadOptions(q: string) {
    // cancel previous request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const items = await fetchOptions(q, controller.signal);
      // If this request was aborted or component unmounted, ignore
      if (controller.signal.aborted || !mountedRef.current) return;

      setOptions(items);
    } catch (e: unknown) {
      if (!mountedRef.current) return;

      // Ignore abort errors (normal during typing)
      if (e instanceof DOMException && e.name === "AbortError") return;

      if (e instanceof UnauthorizedError) {
        router.replace("/login");
        return;
      }

      setOptions([]);
    } finally {
      if (!mountedRef.current) return;
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  // Fetch when user types (debounced)
  useEffect(() => {
    const q = query.trim();

    if (value && q === getName(value)) return;

    const timer = setTimeout(() => {
      void loadOptions(q);
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, value, getName]);

  function handleChange(v: string) {
    setQuery(v);
    setOpen(true);

    if (!value) return;

    const typed = v.trim();
    const selected = value ? getName(value).trim() : "";

    if (!clearedForSelectionRef.current && typed !== selected) {
      clearedForSelectionRef.current = true;
      onClear();
    }
  }

  return (
    <div ref={boxRef} className={["relative", className].join(" ")}>
      {label && (
        <label className="text-xs font-medium text-gray-300">{label}</label>
      )}

      {/* Selection area */}
      <div
        className={[
          "flex relative mt-2 rounded-xl border border-dashed",
          "h-10 flex items-center",
          "bg-white/3 transition-colors",
          "focus-within:border-custom-sand-dune",
          "focus-within:bg-white/6",
          showShadow ? "shadow-hard-br" : "",
          error ? "border-red-500" : "border-white/30",
        ].join(" ")}
      >
        {/* Input */}
        <div className="flex items-center px-3 py-2 gap-2 flex-1">
          {/* Search / Selected indicator */}
          <div className="w-5 shrink-0 flex items-center justify-center">
            {value ? (
              <Check size={16} className="text-green-400" />
            ) : (
              <Search size={15} className="text-custom-sand-dune" />
            )}
          </div>

          {/* Input */}
          <input
            className="
              min-w-0 flex-1
              bg-transparent text-sm text-white
              outline-none
              placeholder:text-gray-500
            "
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={() => {
              handleOpen();

              if (options.length === 0) {
                void loadOptions("");
              }
            }}
            placeholder={gt("searchAndSelect")}
          />

          {/* Fixed action area */}
          <div className="w-6 shrink-0 flex items-center justify-center">
            {loading ? (
              <RotateCw
                className="animate-spin text-custom-sand-dune"
                size={17}
              />
            ) : value ? (
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setQuery("");
                  setOptions([]);
                  setOpen(false);
                  clearedForSelectionRef.current = false;
                  abortRef.current?.abort();
                }}
                className="text-gray-400 hover:text-red-400 transition-colors"
                aria-label={gt("clearSelection")}
              >
                <SquareX size={18} />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Dropdown */}
      {open && (
        <div
          className={[
            "absolute z-20 w-full overflow-hidden",
            "rounded-xl border border-white/15",
            "bg-gray-800 shadow-xl",
            openUpward ? "bottom-full mb-2" : "top-full mt-2",
          ].join(" ")}
        >
          <div className="px-3 py-2 border-b border-white/10">
            <span
              className="text-[10px] uppercase tracking-wider
            text-gray-500 font-semibold"
            >
              {gt("availableOptions")}
            </span>
          </div>

          <div className="max-h-60 overflow-auto p-1.5">
            {!loading && options.length === 0 ? (
              <div className="px-3 py-4 text-sm text-gray-500 text-center">
                {gt("errors.noResults")}
              </div>
            ) : (
              options.map((item, i) => {
                const isSelected = !!value && getName(value) === getName(item);

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      setOpen(false);
                      setQuery(getName(item));
                      clearedForSelectionRef.current = false;
                    }}
                    className={[
                      "flex items-center justify-between w-full",
                      "rounded-lg px-3 py-2.5 text-left",
                      "transition-colors",
                      isSelected
                        ? "bg-custom-sand-dune/15"
                        : "hover:bg-white/10",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "text-sm",
                        isSelected
                          ? "text-custom-sand-dune font-semibold"
                          : "text-gray-200",
                      ].join(" ")}
                    >
                      {getName(item)}
                    </span>

                    {isSelected ? (
                      <Check size={16} className="text-custom-sand-dune" />
                    ) : (
                      <span className="text-gray-500">
                        <Search size={14} />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Selected indicator */}
      {/* {value && !open && (
        <div className="flex items-center gap-2 mt-2">
          <Check size={13} className="text-green-400" />
          <span className="text-xs text-gray-400">{gt("itemsSelected")}</span>
        </div>
      )} */}

      {/* Error */}
      {error && (
        <p className="text-red-400 text-xs mt-1.5 font-medium animate-pulse">
          {error}
        </p>
      )}
    </div>
  );
}
