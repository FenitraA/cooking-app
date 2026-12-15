import imageCompression from "browser-image-compression";
import { UnauthorizedError } from "./errors";
import {
  CloudinaryUploadResult,
  DatePreset,
  PaginationVariables,
} from "./types";
import { BASE_URL } from "./variables";
import {
  IngredientBase,
  IngredientStockRead,
  IngredientTypeBase,
  IngredientUnitBase,
  SellerBase,
} from "./ingredient/types";
import { MealIngredientRead, RecipeBase } from "./recipe/types";
import { ItemCategoryBase } from "./shopping/types";
import { toSnakeCase } from "./case-converter";

export const getIngredientUnitName = (g: IngredientUnitBase) =>
  g.name.toLocaleString();
export const getIngredientTypeName = (g: IngredientTypeBase) =>
  g.name.toLocaleString();
export const getItemCategoryName = (g: ItemCategoryBase) =>
  g.name.toLocaleString();
export const getSellerName = (s: SellerBase) => s.name.toLocaleString();
export const getIngredientName = (i: IngredientBase) => i.name.toLocaleString();
export const getRecipeName = (i: RecipeBase) => i.name.toLocaleString();
export const getIngredientStockName = (i: IngredientStockRead) =>
  `${i.sellerName} - ${formatNumberToCurrency(i.ingredientStock.unitCost)} / ${formatNumber(i.quantityLeft)}${i.ingredientUnit} `;
export const getIngredientStockNameSimple = (i: IngredientStockRead) =>
  `${i.sellerName} - ${formatNumberToCurrency(i.ingredientStock.unitCost)}/${i.ingredientUnit} `;
export const getMealIngredientStockDescription = (i: MealIngredientRead) =>
  `${i.sellerName} - ${formatNumberToCurrency(i.unitCost)}/${i.ingredientUnit}`;

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export async function safeReadError(res: Response) {
  try {
    const text = await res.text();
    // if FastAPI returns JSON error, still show something useful
    return text?.slice(0, 400);
  } catch {
    return null;
  }
}

export function getPageAndPerPageValues(
  offset: number,
  limit: number,
  totalResults: number,
): PaginationVariables {
  const perPage = limit;
  const currentPage = Math.floor(offset / perPage) + 1;
  const totalPages = Math.ceil(totalResults / perPage);

  return { currentPage, perPage, totalPages };
}

export function getPaginationValues(
  currentPage: number,
  perPage: number,
): { offset: number; limit: number } {
  const limit = perPage;
  const offset = (currentPage - 1) * perPage;
  return { offset, limit };
}

export function normStr(value: unknown): string {
  if (value == null) return "";

  if (typeof value === "string") {
    return value.trim();
  }

  return String(value).trim();
}
export function formatNumber(
  value: string | number,
  decimals: number = 2,
): string {
  const number = typeof value === "string" ? Number.parseFloat(value) : value;

  if (!Number.isFinite(number)) {
    return "";
  }

  return Number(number.toFixed(decimals)).toString();
}
export function formatNumberToCurrency(value: string | number): string {
  const number = typeof value === "string" ? Number.parseFloat(value) : value;

  if (Number.isNaN(number)) {
    return "";
  }

  return new Intl.NumberFormat("fr-MG", {
    style: "currency",
    currency: "MGA",
    minimumFractionDigits: 0, // Ariary usually has no decimals
    maximumFractionDigits: 4,
  }).format(number);
}

export function formatWithCommas(n: number) {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
export function formattedToRawNumber(n: string) {
  return Number(n);
}

export async function uploadImagesToCloudinary(
  files: File[],
  folder: string,
): Promise<CloudinaryUploadResult[]> {
  if (files.length === 0) return [];

  // 1) Ask your FastAPI backend for a signature
  //    Adjust URL to your backend proxy route if needed.
  const signRes = await fetch(
    `${BASE_URL}/proxy/cloudinary/sign?folder=${folder}`,
    {
      method: "GET",
      credentials: "include",
    },
  );

  if (!signRes.ok) {
    const text = await signRes.text();
    throw new Error(`Failed to get upload signature: ${text}`);
  }

  const signed = (await signRes.json()) as {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    signature: string;
    folder: string;
  };

  // 2) Upload each file to Cloudinary
  const uploads = files.map(async (file) => {
    const compressedFile = await imageCompression(file, {
      maxSizeMB: 1,
      maxWidthOrHeight: 1200,
      useWebWorker: true,
      initialQuality: 0.8,
      fileType: "image/webp",
    });
    const webpFile = new File(
      [compressedFile],
      file.name.replace(/\.\w+$/, ".webp"),
      {
        type: "image/webp",
      },
    );
    const form = new FormData();
    form.append("file", webpFile);
    form.append("api_key", signed.apiKey);
    form.append("timestamp", String(signed.timestamp));
    form.append("signature", signed.signature);
    form.append("folder", signed.folder);

    // optional: add tags/context if you want
    // form.append("tags", "lot");
    // form.append("context", "source=lot_registration");

    const uploadUrl = `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`;

    const res = await fetch(uploadUrl, {
      method: "POST",
      body: form,
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Cloudinary upload failed: ${errText}`);
    }

    const data = (await res.json()) as CloudinaryUploadResult;
    return {
      publicId: data.publicId,
      secureUrl: data.secureUrl,
      width: data.width,
      height: data.height,
      bytes: data.bytes,
      format: data.format,
    };
  });

  // If any single upload fails, Promise.all rejects (good for atomicity flow)
  const results = await Promise.allSettled(uploads);

  const successes = results
    .filter((r) => r.status === "fulfilled")
    .map((r) => (r as PromiseFulfilledResult<CloudinaryUploadResult>).value);

  const failures = results.filter((r) => r.status === "rejected");

  if (failures.length > 0) {
    await deleteCloudinaryImages(successes.map((s) => s.publicId));
    throw new Error("Upload failed. Rolled back.");
  }

  return successes;
}

export async function deleteCloudinaryImages(imageIds: string[]) {
  if (imageIds.length === 0) return;

  const res = await fetch(`${BASE_URL}/proxy/lots/images/delete-many`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ image_ids: imageIds }),
  });

  if (res.status === 401) throw new UnauthorizedError("Unauthorized");
  if (!res.ok) throw new Error(await res.text().catch(() => "Request failed"));

  return res.json();
}

export function formatDateFR(dateInput: string | Date): string {
  return new Date(dateInput).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function formatDateFRNoTime(dateInput: string | Date): string {
  return new Date(dateInput).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function getWeekRange(date: Date) {
  const start = new Date(date);

  const day = start.getDay();
  const diff = day === 0 ? -6 : 1 - day;

  start.setDate(start.getDate() + diff);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  return { start, end };
}

export function getDateRange(preset: DatePreset) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startOfWeek = new Date(today);
  const day = today.getDay();

  startOfWeek.setDate(today.getDate() - (day === 0 ? 6 : day - 1));

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);

  switch (preset) {
    case "thisWeek":
      return {
        start: startOfWeek,
        end: endOfWeek,
      };

    case "lastWeek": {
      const start = new Date(startOfWeek);
      start.setDate(start.getDate() - 7);

      const end = new Date(start);
      end.setDate(end.getDate() + 6);

      return { start, end };
    }
    case "last7Days": {
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      return { start, end: today };
    }

    case "last30Days": {
      const start = new Date(today);
      start.setDate(start.getDate() - 29);
      return { start, end: today };
    }
    case "thisMonth":
      return {
        start: new Date(today.getFullYear(), today.getMonth(), 1),
        end: new Date(today.getFullYear(), today.getMonth() + 1, 0),
      };

    case "lastMonth":
      return {
        start: new Date(today.getFullYear(), today.getMonth() - 1, 1),
        end: new Date(today.getFullYear(), today.getMonth(), 0),
      };

    case "lastThreeMonths": {
      const start = new Date(today);
      start.setMonth(start.getMonth() - 3);

      return {
        start,
        end: today,
      };
    }

    case "lastSixMonths": {
      const start = new Date(today);
      start.setMonth(start.getMonth() - 6);
      return { start, end: today };
    }

    case "thisYear":
      return {
        start: new Date(today.getFullYear(), 0, 1),
        end: today,
      };

    case "lastYear":
      return {
        start: new Date(today.getFullYear() - 1, 0, 1),
        end: new Date(today.getFullYear() - 1, 11, 31),
      };

    default: {
      if (preset.startsWith("month-")) {
        const [, year, month] = preset.split("-").map(Number);

        return {
          start: new Date(year, month - 1, 1),
          end: new Date(year, month, 0),
        };
      }

      return { start: today, end: today };
    }
  }
}

export function getMonday() {
  const today = new Date();
  const day = today.getDay();
  const diff = day === 0 ? -6 : 1 - day;

  const monday = new Date(today);
  monday.setDate(today.getDate() + diff);

  return monday;
}
export function getMonthOptions() {
  const today = new Date();

  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - index, 1);

    return {
      value: `month-${date.getFullYear()}-${date.getMonth() + 1}`,
      label: date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
    };
  });
}
export function appendSearchParams(
  params: URLSearchParams,
  searchParams: Record<string, unknown>,
  transformers: Record<string, (value: unknown) => string> = {},
) {
  Object.entries(searchParams).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;

    const snakeKey = toSnakeCase(key);
    const transform = transformers[key] ?? String;

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null) {
          params.append(snakeKey, transform(item));
        }
      });
    } else {
      params.set(snakeKey, transform(value));
    }
  });
}