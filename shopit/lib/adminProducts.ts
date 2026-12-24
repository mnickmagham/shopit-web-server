import Cookies from "js-cookie";
import axios from "axios";
import { ADMIN_COOKIE, getAdminToken } from "./adminSession";

// Admin inventory API client. Every call carries the admin token in the
// body — the repo's established convention (see adminSession.ts) — and
// 401 is the only error that means "session dead": a network blip must
// never look like a rejected admin.

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

export interface AdminProduct {
  _id: string;
  id?: string;
  title: string;
  available: number | boolean;
  price: number;
  description?: string;
  pictureUrls?: string[];
  categories?: string[];
  tags?: string[];
  options?: string[];
  info?: { infoTitle: string; info: string }[];
  hidden?: boolean;
  // Discount fields for the storefront's hot-offers strip. discountPercent
  // is 0 when there is no discount; discountEndsAt is an ISO string or null.
  discountPercent?: number;
  discountEndsAt?: string | null;
}

export interface AdminListResult {
  products: AdminProduct[];
  totalProducts: number;
  totalPages: number;
  currentPage: number;
}

const isUnauthorized = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "response" in error &&
  (error as { response?: { status?: number } }).response?.status === 401;

// output: AdminListResult | { error: "unauthorized" | "connection" }
export const fetchAdminProducts = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  availableOnly?: boolean;
}): Promise<AdminListResult | { error: "unauthorized" | "connection" }> => {
  const token = getAdminToken();
  if (!token) return { error: "unauthorized" };
  try {
    const res = await axios.post(`${baseUrl}/api/admin/products/list`, {
      ...params,
      adminToken: token,
    });
    return res.data as AdminListResult;
  } catch (error: unknown) {
    if (isUnauthorized(error)) {
      Cookies.remove(ADMIN_COOKIE);
      return { error: "unauthorized" };
    }
    return { error: "connection" };
  }
};

// output: string[] | { error: "unauthorized" | "connection" }
export const fetchAdminCategories = async (): Promise<
  string[] | { error: "unauthorized" | "connection" }
> => {
  const token = getAdminToken();
  if (!token) return { error: "unauthorized" };
  try {
    const res = await axios.post(`${baseUrl}/api/admin/products/categories`, {
      adminToken: token,
    });
    return (res.data as { categories: string[] }).categories;
  } catch (error: unknown) {
    if (isUnauthorized(error)) {
      Cookies.remove(ADMIN_COOKIE);
      return { error: "unauthorized" };
    }
    return { error: "connection" };
  }
};

// The confirm call: one batch of staged edits. The server validates each
// item independently and reports what landed (updated) and what didn't
// (failed) — the UI must show both.
// output: { updated, failed } | { error: "unauthorized" | "connection" }
export const confirmAdminProductChanges = async (
  changes: { id: string; patch: Record<string, unknown> }[]
): Promise<
  | { updated: unknown[]; failed: { id: string; reason: string }[] }
  | { error: "unauthorized" | "connection" }
> => {
  const token = getAdminToken();
  if (!token) return { error: "unauthorized" };
  try {
    const res = await axios.post(`${baseUrl}/api/admin/products/update`, {
      changes,
      adminToken: token,
    });
    return res.data as { updated: unknown[]; failed: { id: string; reason: string }[] };
  } catch (error: unknown) {
    if (isUnauthorized(error)) {
      Cookies.remove(ADMIN_COOKIE);
      return { error: "unauthorized" };
    }
    return { error: "connection" };
  }
};

// Hard delete of one product — irreversible, so the panel only reaches this
// after the typed-name confirmation dialog. 404 means the product was
// already gone; the caller treats it as "nothing left to delete".
// output: { ok: true } | { error: "not-found" | "unauthorized" | "connection" }
export const deleteAdminProduct = async (
  id: string
): Promise<{ ok: true } | { error: "not-found" | "unauthorized" | "connection" }> => {
  const token = getAdminToken();
  if (!token) return { error: "unauthorized" };
  try {
    await axios.post(`${baseUrl}/api/admin/products/delete`, {
      id,
      adminToken: token,
    });
    return { ok: true };
  } catch (error: unknown) {
    if (isUnauthorized(error)) {
      Cookies.remove(ADMIN_COOKIE);
      return { error: "unauthorized" };
    }
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 404) return { error: "not-found" };
    return { error: "connection" };
  }
};