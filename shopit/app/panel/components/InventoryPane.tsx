"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AdminProduct,
  confirmAdminProductChanges,
  deleteAdminProduct,
  fetchAdminCategories,
  fetchAdminProducts,
} from "@/lib/adminProducts";

// The inventory tab: filter bar + product table, per-item edit drawer, and
// a staged confirm bar. Nothing touches the database until the admin
// confirms — the confirm bar is the single write moment, by design.

const PAGE_SIZE = 10;

// A staged entry is either a field patch or a delete intention; the confirm
// bar splits them and routes deletes to the dedicated delete endpoint.
type Draft = Partial<
  Pick<
    AdminProduct,
    | "title"
    | "price"
    | "available"
    | "hidden"
    | "description"
    | "pictureUrls"
    | "categories"
    | "tags"
    | "options"
    | "info"
    | "discountPercent"
    | "discountEndsAt"
  >
> & { __delete__?: boolean };

type Staged = Map<string, Draft>;

function statusOf(p: AdminProduct): { label: string; className: string } {
  if (p.hidden) return { label: "مخفی", className: "bg-[#e8e8ed] text-[#4a4a55]" };
  if (!p.available) return { label: "ناموجود", className: "bg-[#fde8e8] text-[#b42323]" };
  return { label: "موجود", className: "bg-[#e3f2e8] text-[#1e7a45]" };
}

const inputClass =
  "w-full h-11 px-3 bg-white border border-[#d9d9d9] rounded-md text-[#222] outline-none focus:border-[#fcb800] focus:ring-1 focus:ring-[#fcb800]/40 transition-colors";

export function InventoryPane() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<"connection" | "unauthorized" | null>(null);

  const [staged, setStaged] = useState<Staged>(new Map());
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null);
  const [deleteText, setDeleteText] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [confirmResult, setConfirmResult] = useState<string | null>(null);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(
    async (p: number, s: string, c: string, only: boolean) => {
      setLoading(true);
      const res = await fetchAdminProducts({
        page: p,
        limit: PAGE_SIZE,
        search: s || undefined,
        category: c || undefined,
        availableOnly: only || undefined,
      });
      if ("error" in res) {
        setLoadError(res.error);
        setLoading(false);
        return;
      }
      setProducts(res.products);
      setTotal(res.totalProducts);
      setTotalPages(res.totalPages);
      setLoadError(null);
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    load(page, search, category, availableOnly);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, category, availableOnly, load]);

  // Debounced search: keystrokes wait 350ms before they hit the API.
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(1);
      load(1, search, category, availableOnly);
    }, 350);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    fetchAdminCategories().then((res) => {
      if (!("error" in res)) setCategories(res);
    });
  }, []);

  const stagedIds = useMemo(() => new Set(staged.keys()), [staged]);

  const stageEdit = (product: AdminProduct) => {
    setEditing(product);
    setDraft({
      title: product.title,
      price: product.price,
      available: !!product.available,
      hidden: !!product.hidden,
      description: product.description ?? "",
      pictureUrls: [...(product.pictureUrls ?? [])],
      categories: [...(product.categories ?? [])],
      tags: [...(product.tags ?? [])],
      options: [...(product.options ?? [])],
      info: (product.info ?? []).map((i) => ({ ...i })),
      discountPercent: product.discountPercent ?? 0,
      discountEndsAt: product.discountEndsAt ?? null,
    });
  };

  // A patch is only staged when it differs from the product as loaded;
  // saving an unchanged drawer stages nothing and the confirm bar ignores it.
  const stageDrawer = () => {
    if (!editing) return;
    const patch: Draft = {};
    const orig: AdminProduct = editing;
    if (draft.title !== undefined && draft.title !== orig.title) patch.title = draft.title;
    if (draft.price !== undefined && draft.price !== orig.price) patch.price = draft.price;
    if (draft.available !== undefined && !!draft.available !== !!orig.available)
      patch.available = draft.available;
    if (draft.hidden !== undefined && !!draft.hidden !== !!orig.hidden)
      patch.hidden = draft.hidden;
    if ((draft.description ?? "") !== (orig.description ?? "")) patch.description = draft.description;
    if (JSON.stringify(draft.pictureUrls) !== JSON.stringify(orig.pictureUrls ?? []))
      patch.pictureUrls = draft.pictureUrls;
    if (JSON.stringify(draft.categories) !== JSON.stringify(orig.categories ?? []))
      patch.categories = draft.categories;
    if (JSON.stringify(draft.tags) !== JSON.stringify(orig.tags ?? [])) patch.tags = draft.tags;
    if (JSON.stringify(draft.options) !== JSON.stringify(orig.options ?? []))
      patch.options = draft.options;
    if (JSON.stringify(draft.info) !== JSON.stringify(orig.info ?? [])) patch.info = draft.info;
    if ((draft.discountPercent ?? 0) !== (orig.discountPercent ?? 0))
      patch.discountPercent = draft.discountPercent ?? 0;
    const origEnds = orig.discountEndsAt
      ? new Date(orig.discountEndsAt).toISOString()
      : null;
    const draftEnds = draft.discountEndsAt
      ? new Date(draft.discountEndsAt).toISOString()
      : null;
    if (draftEnds !== origEnds) patch.discountEndsAt = draftEnds;

    setStaged((prev) => {
      const next = new Map(prev);
      if (Object.keys(patch).length === 0) {
        // Unstaging an edit must not silently erase a staged delete.
        if (next.get(editing._id)?.__delete__) return prev;
        next.delete(editing._id);
      } else {
        next.set(editing._id, patch);
      }
      return next;
    });
    setEditing(null);
  };

  const discardAll = () => {
    setStaged(new Map());
    setConfirmResult(null);
  };

  const confirmAll = async () => {
    setConfirming(true);
    setConfirmResult(null);
    const edits = [...staged.entries()]
      .filter(([, patch]) => !patch.__delete__)
      .map(([id, patch]) => ({ id, patch: patch as Record<string, unknown> }));
    const deleteIds = [...staged.entries()]
      .filter(([, patch]) => patch.__delete__)
      .map(([id]) => id);

    const messages: string[] = [];
    const failedTitles: string[] = [];
    const errors: string[] = [];

    // Deletions first, then edits — both run in the same confirm moment.
    // One failure never blocks the rest: the admin is told exactly what landed.
    for (const id of deleteIds) {
      const res = await deleteAdminProduct(id);
      if ("ok" in res) continue;
      if (res.error === "not-found") continue; // already gone; nothing to undo
      const title = products.find((p) => p._id === id)?.title ?? id;
      if (res.error === "unauthorized") {
        errors.push("نشست نامعتبر است؛ دوباره وارد شوید");
        break;
      }
      errors.push(`خطا در حذف «${title}»`);
    }

    if (edits.length > 0) {
      const res = await confirmAdminProductChanges(edits);
      if ("error" in res) {
        if (res.error === "unauthorized") errors.push("نشست نامعتبر است؛ دوباره وارد شوید");
        else errors.push("خطا در ارتباط با سرور؛ ویرایش‌ها ذخیره نشد");
      } else {
        messages.push(`${res.updated.length} کالا به‌روزرسانی شد`);
        for (const f of res.failed) {
          failedTitles.push(products.find((p) => p._id === f.id)?.title ?? f.id);
        }
      }
    }

    const deletedCount = deleteIds.length - errors.filter((e) => e.includes("حذف")).length;
    if (deleteIds.length > 0 && deletedCount > 0) {
      messages.unshift(`${deletedCount} کالا حذف شد`);
    }

    setConfirming(false);
    const parts = [...messages];
    if (failedTitles.length > 0) {
      parts.push(`${failedTitles.length} مورد ناموفق: ${failedTitles.join("، ")}`);
    }
    setConfirmResult(errors.length > 0 ? [...errors, ...parts].join(" ") : parts.join("، "));
    setStaged(new Map());
    load(page, search, category, availableOnly);
  };

  if (loadError === "unauthorized") {
    return (
      <section className="bg-white border border-[#d1d1d1] rounded-md py-10 px-6 text-center">
        <p className="text-sm text-[#777]">نشست مدیر منقضی شده است؛ دوباره وارد شوید.</p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Filter bar */}
      <section className="bg-white border border-[#d1d1d1] rounded-md p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[180px]">
            <span className="block text-[13px] text-[#777] mb-1">جستجو</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="عنوان یا توضیح کالا…"
              className={inputClass}
            />
          </label>
          <label className="min-w-[150px]">
            <span className="block text-[13px] text-[#777] mb-1">دسته‌بندی</span>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">همه</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 h-11 text-sm text-[#555] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => {
                setAvailableOnly(e.target.checked);
                setPage(1);
              }}
              className="w-4 h-4 accent-[#fcb800]"
            />
            فقط ناموجودها
          </label>
        </div>
        <div className="mt-3 text-xs text-[#999]">
          {loading ? "در حال بارگذاری…" : `${total} کالا`}
        </div>
      </section>

      {loadError === "connection" && (
        <section className="bg-[#fde8e8] border border-[#f5c2c2] rounded-md p-4 text-sm text-[#b42323]">
          ارتباط با سرور برقرار نشد.{" "}
          <button
            type="button"
            onClick={() => load(page, search, category, availableOnly)}
            className="font-semibold underline"
          >
            تلاش دوباره
          </button>
        </section>
      )}

      {/* Staged confirm bar */}
      {stagedIds.size > 0 && (
        <section className="sticky bottom-4 z-10 bg-[#16181d] text-white rounded-lg shadow-xl px-5 py-3.5 flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold">
            {stagedIds.size} تغییر در انتظار تأیید
          </span>
          <div className="ms-auto flex items-center gap-2">
            <button
              type="button"
              onClick={discardAll}
              disabled={confirming}
              className="px-4 h-9 rounded-md text-sm text-[#aab0ba] hover:text-white transition-colors disabled:opacity-50"
            >
              لغو تغییرات
            </button>
            <button
              type="button"
              onClick={confirmAll}
              disabled={confirming}
              className="px-5 h-9 rounded-md text-sm font-bold bg-[#fcb800] text-[#16181d] hover:bg-[#e5a700] transition-colors disabled:opacity-60"
            >
              {confirming ? "در حال ذخیره…" : "تأیید و ذخیره"}
            </button>
          </div>
        </section>
      )}

      {confirmResult && (
        <section className="bg-white border border-[#d1d1d1] rounded-md p-4 text-sm text-[#222]">
          {confirmResult}
        </section>
      )}

      {/* Product list */}
      <section className="bg-white border border-[#d1d1d1] rounded-md overflow-hidden">
        <table className="hidden sm:table w-full text-sm">
          <thead>
            <tr className="text-right text-xs text-[#999] border-b border-[#eee]">
              <th className="font-normal px-4 py-3">تصویر</th>
              <th className="font-normal px-4 py-3">عنوان</th>
              <th className="font-normal px-4 py-3">قیمت</th>
              <th className="font-normal px-4 py-3">دسته‌ها</th>
              <th className="font-normal px-4 py-3">وضعیت</th>
              <th className="font-normal px-4 py-3">ویرایش</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const st = statusOf(p);
              const isStaged = stagedIds.has(p._id);
              return (
                <tr
                  key={p._id}
                  className={`border-b border-[#f3f3f3] last:border-0 hover:bg-[#fafafa] ${
                    isStaged ? "bg-[#fff8e6]" : ""
                  }`}
                >
                  <td className="px-4 py-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.pictureUrls?.[0] ?? ""}
                      alt=""
                      width={40}
                      height={40}
                      className="rounded object-cover bg-[#f1f1f1]"
                    />
                  </td>
                  <td className="px-4 py-3 font-medium text-[#222]">{p.title}</td>
                  <td className="px-4 py-3">{p.price.toLocaleString("fa-IR")}</td>
                  <td className="px-4 py-3 text-[#777] text-xs">
                    {(p.categories ?? []).join("، ")}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${st.className}`}>
                      {st.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => stageEdit(p)}
                      className="text-[13px] font-semibold text-[#9a6b00] hover:underline"
                    >
                      ویرایش
                    </button>
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && !loading && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#999]">
                  کالایی با این فیلترها پیدا نشد.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Mobile cards */}
        <ul className="sm:hidden divide-y divide-[#f3f3f3]">
          {products.map((p) => {
            const st = statusOf(p);
            return (
              <li key={p._id} className={`px-4 py-3.5 ${stagedIds.has(p._id) ? "bg-[#fff8e6]" : ""}`}>
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.pictureUrls?.[0] ?? ""} alt="" width={44} height={44} className="rounded object-cover bg-[#f1f1f1]" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-[#222] truncate">{p.title}</div>
                    <div className="text-xs text-[#999] mt-0.5">
                      {p.price.toLocaleString("fa-IR")} تومان
                    </div>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${st.className}`}>
                    {st.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => stageEdit(p)}
                  className="mt-2 text-[13px] font-semibold text-[#9a6b00] hover:underline"
                >
                  ویرایش
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-4 h-9 rounded-md text-sm border border-[#d1d1d1] bg-white disabled:opacity-40"
          >
            قبلی
          </button>
          <span className="text-sm text-[#777]">
            صفحه {page} از {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 h-9 rounded-md text-sm border border-[#d1d1d1] bg-white disabled:opacity-40"
          >
            بعدی
          </button>
        </div>
      )}

      {/* Edit drawer */}
      {editing && (
        <div className="fixed inset-0 z-20 bg-black/40 flex justify-start" onClick={() => setEditing(null)}>
          <div
            className="bg-white w-full max-w-md h-full overflow-y-auto p-6 shadow-2xl"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-[#222]">ویرایش کالا</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="بستن"
                className="text-[#999] hover:text-[#222] text-xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <label className="block">
                <span className="block text-[13px] text-[#777] mb-1">عنوان</span>
                <input
                  className={inputClass}
                  value={draft.title ?? ""}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="block text-[13px] text-[#777] mb-1">قیمت (تومان)</span>
                <input
                  type="number"
                  min={0}
                  className={inputClass}
                  value={draft.price ?? 0}
                  onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })}
                />
              </label>
              {/* Discount: percent + optional expiry. The storefront shows a
                  struck-through original price only while the discount is
                  active and unexpired. */}
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-[13px] text-[#777] mb-1">
                    درصد تخفیف (۰ = بدون تخفیف)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    className={inputClass}
                    value={draft.discountPercent ?? 0}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        discountPercent: Math.min(90, Math.max(0, Number(e.target.value))),
                      })
                    }
                  />
                </label>
                <label className="block">
                  <span className="block text-[13px] text-[#777] mb-1">
                    پایان تخفیف (اختیاری)
                  </span>
                  <input
                    type="date"
                    dir="ltr"
                    className={inputClass}
                    value={
                      draft.discountEndsAt
                        ? new Date(draft.discountEndsAt).toISOString().slice(0, 10)
                        : ""
                    }
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        discountEndsAt: e.target.value
                          ? new Date(`${e.target.value}T23:59:59`).toISOString()
                          : null,
                      })
                    }
                  />
                </label>
              </div>
              {(draft.discountPercent ?? 0) > 0 && (draft.price ?? 0) > 0 && (
                <p className="text-xs text-[#9a6b00] -mt-2">
                  قیمت نهایی با تخفیف:{" "}
                  {Math.round(
                    (draft.price ?? 0) * (1 - (draft.discountPercent ?? 0) / 100)
                  ).toLocaleString("fa-IR")}{" "}
                  تومان
                </p>
              )}
              <div className="flex gap-6">
                <label className="flex items-center gap-2 text-sm text-[#555] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!draft.available}
                    onChange={(e) => setDraft({ ...draft, available: e.target.checked })}
                    className="w-4 h-4 accent-[#fcb800]"
                  />
                  موجود
                </label>
                <label className="flex items-center gap-2 text-sm text-[#555] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!draft.hidden}
                    onChange={(e) => setDraft({ ...draft, hidden: e.target.checked })}
                    className="w-4 h-4 accent-[#fcb800]"
                  />
                  مخفی از فروشگاه
                </label>
              </div>
              <label className="block">
                <span className="block text-[13px] text-[#777] mb-1">توضیحات</span>
                <textarea
                  rows={3}
                  className={`${inputClass} h-auto py-2`}
                  value={draft.description ?? ""}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </label>

              <StringListField
                label="تصاویر (آدرس تصویر)"
                values={draft.pictureUrls ?? []}
                onChange={(v) => setDraft({ ...draft, pictureUrls: v })}
                placeholder="https://…"
              />
              <StringListField
                label="دسته‌ها"
                values={draft.categories ?? []}
                onChange={(v) => setDraft({ ...draft, categories: v })}
              />
              <StringListField
                label="برچسب‌ها"
                values={draft.tags ?? []}
                onChange={(v) => setDraft({ ...draft, tags: v })}
              />
              <StringListField
                label="گزینه‌ها"
                values={draft.options ?? []}
                onChange={(v) => setDraft({ ...draft, options: v })}
              />

              <div>
                <span className="block text-[13px] text-[#777] mb-1">مشخصات</span>
                <div className="flex flex-col gap-2">
                  {(draft.info ?? []).map((row, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        className={inputClass}
                        placeholder="نام"
                        value={row.infoTitle}
                        onChange={(e) => {
                          const info = [...(draft.info ?? [])];
                          info[i] = { ...row, infoTitle: e.target.value };
                          setDraft({ ...draft, info });
                        }}
                      />
                      <input
                        className={inputClass}
                        placeholder="مقدار"
                        value={row.info}
                        onChange={(e) => {
                          const info = [...(draft.info ?? [])];
                          info[i] = { ...row, info: e.target.value };
                          setDraft({ ...draft, info });
                        }}
                      />
                      <button
                        type="button"
                        aria-label="حذف ردیف"
                        onClick={() => {
                          const info = (draft.info ?? []).filter((_, j) => j !== i);
                          setDraft({ ...draft, info });
                        }}
                        className="shrink-0 px-2 text-[#b42323] hover:text-white hover:bg-[#b42323] rounded transition-colors"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        info: [...(draft.info ?? []), { infoTitle: "", info: "" }],
                      })
                    }
                    className="self-start text-[13px] font-semibold text-[#9a6b00] hover:underline"
                  >
                    + افزودن مشخصه
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-[#eee]">
                <button
                  type="button"
                  onClick={stageDrawer}
                  className="flex-1 h-11 rounded-md font-bold text-sm bg-[#fcb800] text-[#16181d] hover:bg-[#e5a700] transition-colors"
                >
                  ثبت در فهرست تغییرات
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(editing)}
                  className="h-11 px-4 rounded-md text-sm font-semibold text-[#b42323] border border-[#f5c2c2] hover:bg-[#fde8e8] transition-colors"
                >
                  حذف کالا
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-30 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-sm w-full p-6" dir="rtl">
            <h3 className="font-bold text-[#222] mb-2">حذف کالا</h3>
            <p className="text-sm text-[#777] mb-4">
              «{deleteTarget.title}» برای همیشه حذف می‌شود. برای تأیید، نام کالا را
              دقیقاً بنویسید.
            </p>
            <input
              className={inputClass}
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
              placeholder={deleteTarget.title}
            />
            <div className="flex gap-2 mt-4">
              <button
                type="button"
                disabled={deleteText !== deleteTarget.title}
                onClick={() => {
                  setStaged((prev) => {
                    const next = new Map(prev);
                    next.set(deleteTarget._id, { __delete__: true });
                    return next;
                  });
                  setDeleteTarget(null);
                  setDeleteText("");
                  setEditing(null);
                }}
                className="flex-1 h-10 rounded-md text-sm font-bold bg-[#b42323] text-white disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
              >
                حذف
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteText("");
                }}
                className="flex-1 h-10 rounded-md text-sm border border-[#d1d1d1]"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StringListField({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <span className="block text-[13px] text-[#777] mb-1">{label}</span>
      <div className="flex flex-col gap-2">
        {values.map((v, i) => (
          <div key={i} className="flex gap-2">
            <input
              className={inputClass}
              value={v}
              placeholder={placeholder}
              onChange={(e) => {
                const next = [...values];
                next[i] = e.target.value;
                onChange(next);
              }}
            />
            <button
              type="button"
              aria-label="حذف"
              onClick={() => onChange(values.filter((_, j) => j !== i))}
              className="shrink-0 px-2 text-[#b42323] hover:text-white hover:bg-[#b42323] rounded transition-colors"
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange([...values, ""])}
          className="self-start text-[13px] font-semibold text-[#9a6b00] hover:underline"
        >
          + افزودن
        </button>
      </div>
    </div>
  );
}