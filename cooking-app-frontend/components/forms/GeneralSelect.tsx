
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { SquareX, RotateCw } from "lucide-react";

import { UnauthorizedError } from "@/lib/errors";

type StaticOption = {
  value: string;
  label: string;
  group?: string;
};

type Props<T> = {
  translationsKey: string;
  showShadow?: boolean;

  label?: string;
  idParameter?: string;
  value: T | null;
  onSelect: (item: T) => void;
  onClear: () => void;

  getName: (item: T) => string;
  fetchOptions: (id: string, signal?: AbortSignal) => Promise<T[]>;

  placeholder?: string;
  className?: string;

  // New: static select options
  staticOptions?: StaticOption[];
  selectedStaticValue?: string;
  onStaticSelect?: (value: string) => void;
};

export default function GeneralSelect<T>({
  translationsKey = "",
  showShadow = false,
  label,
  idParameter,
  value,
  onSelect,
  onClear,
  getName,
  fetchOptions,
  className,

  staticOptions,
  selectedStaticValue,
  onStaticSelect,
}: Props<T>) {
  const router = useRouter();
  const translation = useTranslations(translationsKey);
  const generalTranslations = useTranslations("General");

  const [query, setQuery] = useState(value ? getName(value) : "");
  const [options, setOptions] = useState<T[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const boxRef = useRef<HTMLDivElement | null>(null);
  const clearedForSelectionRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  // Static select mode
  if (staticOptions) {
    const groups = Array.from(
      new Set(staticOptions.map((option) => option.group).filter(Boolean))
    );

    return (
      <div className={className}>
        {label && (
          <label className="text-xs font-medium text-gray-300">
            {label}
          </label>
        )}

        <select
          value={selectedStaticValue ?? ""}
          onChange={(e) => onStaticSelect?.(e.target.value)}
          className={[
            "w-full rounded-lg border border-white/10",
            "bg-[#202b38] px-4 py-2.5",
            "text-sm text-gray-200 outline-none transition",
            "focus:border-custom-sand-dune/50",
            "focus:ring-1 focus:ring-custom-sand-dune/30",
            showShadow ? "shadow-hard-br" : "",
          ].join(" ")}
        >
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {staticOptions
                .filter((option) => option.group === group)
                .map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
            </optgroup>
          ))}

          {staticOptions
            .filter((option) => !option.group)
            .map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
        </select>
      </div>
    );
  }

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    setQuery(value ? getName(value) : "");
    clearedForSelectionRef.current = false;
  }, [value, getName]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (!boxRef.current) return;
      if (!boxRef.current.contains(e.target as Node)) setOpen(false);
    }

    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function loadOptions(id: string) {
    abortRef.current?.abort();

    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);

    try {
      const items = await fetchOptions(id, controller.signal);

      if (controller.signal.aborted || !mountedRef.current) return;

      setOptions(items);
    } catch (e: unknown) {
      if (!mountedRef.current) return;

      if (e instanceof DOMException && e.name === "AbortError") return;

      if (e instanceof UnauthorizedError) {
        router.replace("/login");
        return;
      }

      setOptions([]);
    } finally {
      if (mountedRef.current && !controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const q = query.trim();

    if ((value && q === getName(value)) || !idParameter) {
      setOptions([]);
      return;
    }

    const timer = setTimeout(() => {
      void loadOptions(idParameter);
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, value, getName, idParameter]);

  function handleChange(v: string) {
    setQuery(v);
    setOpen(true);

    if (!value) return;

    const typed = v.trim();
    const selected = getName(value).trim();

    if (!clearedForSelectionRef.current && typed !== selected) {
      clearedForSelectionRef.current = true;
      onClear();
    }
  }

  return (
    <div ref={boxRef} className={["relative", className].join(" ")}>
      {label && (
        <label className="text-xs font-medium text-gray-300">
          {label}
        </label>
      )}

      <div className="relative">
        <input
          readOnly
          className={[
            "mt-1 h-10 w-full rounded-lg border bg-white/10 text-sm text-white border-white/20",
            "pl-3 pr-10 text-xs outline-none",
            "focus:ring-2 focus:ring-black/10",
            showShadow ? "shadow-hard-br" : "",
          ].join(" ")}
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => {
            setOpen(true);
            if (options.length === 0) void loadOptions("");
          }}
          placeholder={translation("typeToSearch")}
        />

        {open && (
          <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-lg bg-gray-800 shadow-sm">
            <div className="max-h-60 overflow-auto">
              {!loading && options.length === 0 ? (
                <div className="px-3 py-3 text-sm text-gray-500">
                  {translation("errors.noResults")}
                </div>
              ) : (
                options.map((item, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      clearedForSelectionRef.current = false;
                      onSelect(item);
                      setOpen(false);
                      setQuery(getName(item));
                    }}
                    className="w-full cursor-pointer border border-white/10 px-3 py-2 text-left text-sm hover:bg-gray-700"
                  >
                    <div className="font-medium text-gray-300">
                      {getName(item)}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {value && (
          <button
            type="button"
            onClick={() => {
              onClear();
              setQuery("");
              setOptions([]);
              setOpen(false);
              abortRef.current?.abort();
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-100"
            aria-label={generalTranslations("aria.clear")}
          >
            <SquareX size={24} />
          </button>
        )}

        {loading && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            <RotateCw className="animate-spin text-white" size={18} />
          </div>
        )}
      </div>
    </div>
  );
}
