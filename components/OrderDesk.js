"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseAsInteger, parseAsString, useQueryState } from "nuqs";
import { fetchOrder, fetchOrders, fulfillOrder } from "@/lib/orders-api";
import { formatDateTime } from "@/lib/format";
import { buildOrdersQuery, PAGE_SIZE } from "@/lib/orders-query";
import { canFulfill, pickScanTarget } from "@/lib/order-rules";
import OrderList from "./OrderList";
import OrderPanel from "./OrderPanel";
import ExportOrders from "./ExportOrders";
import * as XLSX from "xlsx/xlsx.mjs";

const SORTS = [
  ["createdAt:desc", "Newest first"],
  ["createdAt:asc", "Oldest first"],
  ["total:desc", "Highest total"],
  ["total:asc", "Lowest total"],
];
const STATUS_OPTIONS = [
  ["all", "All statuses"],
  ["new", "New"],
  ["paid", "Paid"],
  ["fulfilled", "Fulfilled"],
  ["cancelled", "Cancelled"],
  ["on_hold", "On hold"],
  ["part_refunded", "Part refunded"],
];
const POLL_MS = 15000;
const REFRESH_MSG =
  "Could not reach the orders API. Check that orders-server.js is running.";

export default function OrderDesk() {
  const [qParam, setQParam] = useQueryState("q", parseAsString.withDefault(""));
  const [status, setStatus] = useQueryState(
    "status",
    parseAsString.withDefault("all"),
  );
  const [sortSel, setSortSel] = useQueryState(
    "sort",
    parseAsString.withDefault("createdAt:desc"),
  );
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1));
  const [q, setQ] = useState(qParam);
  const [list, setList] = useState(null);
  const [listError, setListError] = useState(false);
  const [listStale, setListStale] = useState(false);
  const [detail, setDetail] = useState(null);
  const [fulfill, setFulfill] = useState({ phase: "idle", message: null });
  const [announce, setAnnounce] = useState("");
  const [exportLoading, setExportLoading] = useState(false);

  const reqSeq = useRef(0);
  const detailRef = useRef(null);
  const listRef = useRef(null);
  const fulfillingRef = useRef(false);
  const [sort, dir] = sortSel.split(":");

  useEffect(() => {
    detailRef.current = detail;
  }, [detail]);

  useEffect(() => {
    listRef.current = list;
  }, [list]);

  const refreshDetail = useCallback(async (id) => {
    const res = await fetchOrder(id);
    if (res.ok) {
      setDetail((d) =>
        d?.order?.id === id ? { ...d, order: res.data, phase: "ready" } : d,
      );
    }
  }, []);

  const loadList = useCallback(
    async (quiet = false) => {
      const seq = ++reqSeq.current;
      const res = await fetchOrders(
        buildOrdersQuery({ q: qParam, status, sort, dir, page }),
      );
      if (seq !== reqSeq.current) return;
      if (res.ok) {
        setList(res.data);
        setListError(false);
        setListStale(false);
        if (!quiet) setAnnounce(`${res.data.total} orders`);
        const open = detailRef.current;
        if (open) {
          const fresh = res.data.orders.find((o) => o.id === open.order.id);
          if (fresh && fresh.version !== open.order.version)
            refreshDetail(open.order.id);
        }
      } else {
        if (listRef.current) setListStale(true);
        else setListError(true);
        setAnnounce("Could not load orders");
      }
    },
    [qParam, status, sort, dir, page, refreshDetail],
  );

  useEffect(() => {
    const t = setTimeout(() => void setQParam(q), 250);
    return () => clearTimeout(t);
  }, [q, setQParam]);

  const queryKey = `${qParam}|${status}|${sortSel}`;
  const [prevQueryKey, setPrevQueryKey] = useState(queryKey);
  if (queryKey !== prevQueryKey) {
    setPrevQueryKey(queryKey);
    void setPage(1);
  }

  useEffect(() => {
    const t = setTimeout(() => void loadList(), 0);
    return () => clearTimeout(t);
  }, [loadList]);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible" && !fulfillingRef.current) {
        loadList(true);
      }
    };
    const iv = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(iv);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [loadList]);

  const openOrder = useCallback(async (order) => {
    setFulfill({ phase: "idle", message: null });
    setDetail({ order, phase: "loading" });
    const res = await fetchOrder(order.id);
    setDetail((d) => {
      if (d?.order?.id !== order.id) return d;
      if (res.ok) return { order: res.data, phase: "ready" };
      if (res.status === 404)
        return {
          order,
          phase: "error",
          message: "This order no longer exists.",
        };
      return { order, phase: "error", message: "Could not load this order." };
    });
  }, []);

  const closeOrder = useCallback(() => {
    const id = detailRef.current?.order?.id;
    setDetail(null);
    setFulfill({ phase: "idle", message: null });
    if (id) {
      requestAnimationFrame(() => {
        document.querySelector(`[data-order-id="${id}"]`)?.focus();
      });
    }
  }, []);

  const onSearchSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      void setPage(1);
      void setQParam(q);
      const res = await fetchOrders(
        buildOrdersQuery({ q, status, sort, dir, page: 1 }),
      );
      if (!res.ok) {
        if (!listRef.current) setListError(true);
        return;
      }
      reqSeq.current += 1;
      setList(res.data);
      setListError(false);
      setListStale(false);
      const target = pickScanTarget(res.data.orders, q);
      if (target) {
        openOrder(target);
      } else {
        setAnnounce(
          q.trim() ? `No orders match ${q.trim()}` : `${res.data.total} orders`,
        );
      }
    },
    [q, status, sort, dir, openOrder, setPage, setQParam],
  );

  const onFulfill = useCallback(async () => {
    const order = detailRef.current?.order;
    if (!order || !canFulfill(order)) return;
    fulfillingRef.current = true;
    setFulfill({ phase: "pending", message: null });
    const res = await fulfillOrder(order.id, order.version);
    fulfillingRef.current = false;

    if (res.ok) {
      const updated = res.data;
      setDetail((d) => (d ? { ...d, order: updated, phase: "ready" } : d));
      setList((l) =>
        l
          ? {
              ...l,
              orders: l.orders.map((o) => (o.id === updated.id ? updated : o)),
            }
          : l,
      );
      setFulfill({
        phase: "done",
        message: `Order ${updated.number} marked fulfilled.`,
      });
      setAnnounce(`Order ${updated.number} fulfilled`);
    } else if (res.status === 409) {
      if (res.data?.code === "stale" && res.data.current) {
        setDetail((d) =>
          d ? { ...d, order: res.data.current, phase: "ready" } : d,
        );
        setFulfill({
          phase: "error",
          message:
            "Someone changed this order just now. The latest version is shown, so check it and try again.",
        });
      } else {
        setFulfill({
          phase: "error",
          message: "This order changed on another screen. Reloading it.",
        });
        refreshDetail(order.id);
      }
    } else if (res.status === 422) {
      setFulfill({
        phase: "error",
        message: "The request was rejected as invalid.",
      });
    } else if (res.status === 404) {
      setFulfill({ phase: "error", message: "This order no longer exists." });
    } else if (res.status === 429) {
      setFulfill({
        phase: "error",
        message: "The desk is busy right now. Try again in a moment.",
      });
    } else {
      setFulfill({ phase: "error", message: REFRESH_MSG });
    }
  }, [refreshDetail]);

  // Exports every order matching the current search + filter, all pages.
  const handleExportFile = async () => {
    setExportLoading(true);
    try {
      const all = [];
      let total = Infinity;
      for (let p = 1; all.length < total && p <= 40; p++) {
        const res = await fetchOrders(
          buildOrdersQuery({ q: qParam, status, sort, dir, page: p }),
        );
        if (!res.ok) {
          setAnnounce("Could not export orders");
          return;
        }
        total = res.data.total;
        all.push(...res.data.orders);
        if (res.data.orders.length === 0) break;
      }
      if (!all.length) {
        setAnnounce("Nothing to export");
        return;
      }
      const rows = all.map((o) => ({
        Order: o.number,
        Customer: o.customerName || "Unnamed customer",
        Status: String(o.status ?? "").trim(),
        Items: o.itemCount,
        Total: o.total,
        Date: formatDateTime(o.createdAt),
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Kerbwise-Orders");
      XLSX.writeFile(
        wb,
        `kerbwise-orders${status !== "all" ? `-${status}` : ""}.xlsx`,
      );
      setAnnounce(`Exported ${all.length} orders`);
    } catch (error) {
      console.log("export error", error);
      setAnnounce("Export failed");
    } finally {
      setExportLoading(false);
    }
  };


  const listPhase = listError
    ? "error"
    : listStale
      ? "stale"
      : list
        ? "ready"
        : "loading";
  const totalPages = Math.max(1, Math.ceil((list?.total ?? 0) / PAGE_SIZE));
  const hasFilters = Boolean(qParam.trim()) || status !== "all";

  return (
    <div className="flex flex-col gap-4">
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>

      <ExportOrders
        handleExportFile={handleExportFile}
        exportLoading={exportLoading}
      />

      <form
        role="search"
        onSubmit={onSearchSubmit}
        className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]"
      >
        <label htmlFor="order-search" className="sr-only">
          Search by customer or order number
        </label>
        <input
          id="order-search"
          type="search"
          inputMode="search"
          autoComplete="off"
          className="w-full rounded-lg border border-border bg-surface-2 px-3 py-[0.55rem] text-base text-foreground hover:border-[color-mix(in_srgb,var(--border)_60%,var(--foreground))]"
          placeholder="Search customer or order number"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <label htmlFor="status-filter" className="sr-only">
          Filter by status
        </label>
        <select
          id="status-filter"
          className="w-full rounded-lg border border-border bg-surface-2 px-3 py-[0.55rem] text-base text-foreground hover:border-[color-mix(in_srgb,var(--border)_60%,var(--foreground))]"
          value={status}
          onChange={(e) => void setStatus(e.target.value)}
        >
          {STATUS_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <label htmlFor="sort-orders" className="sr-only">
          Sort orders
        </label>
        <select
          id="sort-orders"
          className="w-full rounded-lg border border-border bg-surface-2 px-3 py-[0.55rem] text-base text-foreground hover:border-[color-mix(in_srgb,var(--border)_60%,var(--foreground))]"
          value={sortSel}
          onChange={(e) => void setSortSel(e.target.value)}
        >
          {SORTS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </form>

      <section aria-label="Order list" aria-busy={listPhase === "loading"}>
        {listPhase === "loading" && !list ? (
          <div className="flex flex-col gap-1" aria-label="Loading orders">
            {Array.from({ length: 8 }, (_, i) => (
              <div
                key={i}
                className="relative h-[3.4rem] overflow-hidden rounded-lg border border-border bg-surface after:absolute after:inset-0 after:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--foreground)_7%,transparent),transparent)] motion-safe:after:animate-shimmer"
              />
            ))}
          </div>
        ) : listPhase === "error" && !list ? (
          <div className="rounded-lg border border-border bg-surface px-4 py-8 text-center">
            <p className="text-danger">{REFRESH_MSG}</p>
            <button
              type="button"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface-2 px-4 py-[0.55rem] font-semibold text-foreground enabled:hover:border-[color-mix(in_srgb,var(--border)_50%,var(--foreground))] disabled:opacity-55 mt-3"
              onClick={() => loadList()}
            >
              Retry
            </button>
          </div>
        ) : list && list.orders.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface px-4 py-8 text-center">
            <p>
              {hasFilters
                ? "No orders match your search or filters."
                : "No orders yet."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface-2 px-4 py-[0.55rem] font-semibold text-foreground enabled:hover:border-[color-mix(in_srgb,var(--border)_50%,var(--foreground))] disabled:opacity-55 mt-3"
                onClick={() => {
                  setQ("");
                  void setStatus("all");
                }}
              >
                Clear search and filters
              </button>
            ) : (
              <p className="text-muted mt-1 text-sm">
                New orders appear here automatically.
              </p>
            )}
          </div>
        ) : list ? (
          <>
            {listPhase === "stale" ? (
              <p className="text-danger mb-2 text-sm" role="alert">
                Could not refresh the list. Showing the last good data.
              </p>
            ) : null}
            <OrderList
              orders={list.orders}
              selectedId={detail?.order?.id}
              onOpen={openOrder}
            />
          </>
        ) : null}
      </section>

      <nav
        className="flex items-center justify-between gap-3"
        aria-label="Pages"
      >
        <button
          type="button"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface-2 px-4 py-[0.55rem] font-semibold text-foreground enabled:hover:border-[color-mix(in_srgb,var(--border)_50%,var(--foreground))] disabled:opacity-55"
          disabled={page <= 1}
          onClick={() => void setPage((p) => Math.max(1, p - 1))}
        >
          Previous
        </button>
        <p className="text-muted text-sm">
          Page {page} of {totalPages} · {list?.total ?? 0} orders
        </p>
        <button
          type="button"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface-2 px-4 py-[0.55rem] font-semibold text-foreground enabled:hover:border-[color-mix(in_srgb,var(--border)_50%,var(--foreground))] disabled:opacity-55"
          disabled={page >= totalPages}
          onClick={() => void setPage((p) => p + 1)}
        >
          Next
        </button>
      </nav>

      {detail ? (
        <OrderPanel
          detail={detail}
          fulfill={fulfill}
          onClose={closeOrder}
          onFulfill={onFulfill}
          onRetryLoad={() => openOrder(detail.order)}
        />
      ) : null}
    </div>
  );
}
