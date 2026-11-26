"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchOrder, fetchOrders, fulfilOrder } from "@/lib/orders-api";
import { buildOrdersQuery, PAGE_SIZE } from "@/lib/orders-query";
import { canFulfil, pickScanTarget } from "@/lib/order-rules";
import OrderList from "./OrderList";
import OrderPanel from "./OrderPanel";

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
];
const POLL_MS = 15000;
const REFRESH_MSG = "Could not reach the orders API. Check that orders-server.js is running.";

export default function OrderDesk() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [status, setStatus] = useState("all");
  const [sortSel, setSortSel] = useState("createdAt:desc");
  const [page, setPage] = useState(1);
  const [list, setList] = useState(null);
  const [listError, setListError] = useState(false);
  const [listStale, setListStale] = useState(false);
  const [detail, setDetail] = useState(null);
  const [fulfil, setFulfil] = useState({ phase: "idle", message: null });
  const [announce, setAnnounce] = useState("");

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
      setDetail((d) => (d?.order?.id === id ? { ...d, order: res.data, phase: "ready" } : d));
    }
  }, []);

  const loadList = useCallback(
    async (quiet = false) => {
      const seq = ++reqSeq.current;
      const res = await fetchOrders(
        buildOrdersQuery({ q: debouncedQ, status, sort, dir, page })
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
          if (fresh && fresh.version !== open.order.version) refreshDetail(open.order.id);
        }
      } else {
        if (listRef.current) setListStale(true);
        else setListError(true);
        setAnnounce("Could not load orders");
      }
    },
    [debouncedQ, status, sort, dir, page, refreshDetail]
  );

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 250);
    return () => clearTimeout(t);
  }, [q]);

  const queryKey = `${debouncedQ}|${status}|${sortSel}`;
  const [prevQueryKey, setPrevQueryKey] = useState(queryKey);
  if (queryKey !== prevQueryKey) {
    setPrevQueryKey(queryKey);
    setPage(1);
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

  const openOrder = useCallback(
    async (order) => {
      setFulfil({ phase: "idle", message: null });
      setDetail({ order, phase: "loading" });
      const res = await fetchOrder(order.id);
      setDetail((d) => {
        if (d?.order?.id !== order.id) return d;
        if (res.ok) return { order: res.data, phase: "ready" };
        if (res.status === 404)
          return { order, phase: "error", message: "This order no longer exists." };
        return { order, phase: "error", message: "Could not load this order." };
      });
    },
    []
  );

  const closeOrder = useCallback(() => {
    const id = detailRef.current?.order?.id;
    setDetail(null);
    setFulfil({ phase: "idle", message: null });
    if (id) {
      requestAnimationFrame(() => {
        document.querySelector(`[data-order-id="${id}"]`)?.focus();
      });
    }
  }, []);

  const onSearchSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setPage(1);
      setDebouncedQ(q);
      const res = await fetchOrders(
        buildOrdersQuery({ q, status, sort, dir, page: 1 })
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
        setAnnounce(q.trim() ? `No orders match ${q.trim()}` : `${res.data.total} orders`);
      }
    },
    [q, status, sort, dir, openOrder]
  );

  const onFulfil = useCallback(async () => {
    const order = detailRef.current?.order;
    if (!order || !canFulfil(order)) return;
    fulfillingRef.current = true;
    setFulfil({ phase: "pending", message: null });
    const res = await fulfilOrder(order.id, order.version);
    fulfillingRef.current = false;

    if (res.ok) {
      const updated = res.data;
      setDetail((d) => (d ? { ...d, order: updated, phase: "ready" } : d));
      setList((l) =>
        l ? { ...l, orders: l.orders.map((o) => (o.id === updated.id ? updated : o)) } : l
      );
      setFulfil({ phase: "done", message: `Order ${updated.number} marked fulfilled.` });
      setAnnounce(`Order ${updated.number} fulfilled`);
    } else if (res.status === 409) {
      if (res.data?.code === "stale" && res.data.current) {
        setDetail((d) => (d ? { ...d, order: res.data.current, phase: "ready" } : d));
        setFulfil({
          phase: "error",
          message: "Someone changed this order just now. The latest version is shown, so check it and try again.",
        });
      } else {
        setFulfil({ phase: "error", message: "This order changed on another screen. Reloading it." });
        refreshDetail(order.id);
      }
    } else if (res.status === 422) {
      setFulfil({ phase: "error", message: "The request was rejected as invalid." });
    } else if (res.status === 404) {
      setFulfil({ phase: "error", message: "This order no longer exists." });
    } else if (res.status === 429) {
      setFulfil({ phase: "error", message: "The desk is busy right now. Try again in a moment." });
    } else {
      setFulfil({ phase: "error", message: REFRESH_MSG });
    }
  }, [refreshDetail]);

  const listPhase = listError
    ? "error"
    : listStale
      ? "stale"
      : list
        ? "ready"
        : "loading";
  const totalPages = Math.max(1, Math.ceil((list?.total ?? 0) / PAGE_SIZE));
  const hasFilters = Boolean(q.trim()) || status !== "all";

  return (
    <div className="flex flex-col gap-4">
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>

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
          className="field"
          placeholder="Search customer or order number"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <label htmlFor="status-filter" className="sr-only">
          Filter by status
        </label>
        <select
          id="status-filter"
          className="field"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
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
          className="field"
          value={sortSel}
          onChange={(e) => setSortSel(e.target.value)}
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
              <div key={i} className="skeleton-row" />
            ))}
          </div>
        ) : listPhase === "error" && !list ? (
          <div className="rounded-lg border border-border bg-surface px-4 py-8 text-center">
            <p className="text-danger">{REFRESH_MSG}</p>
            <button type="button" className="btn mt-3" onClick={() => loadList()}>
              Retry
            </button>
          </div>
        ) : list && list.orders.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface px-4 py-8 text-center">
            <p>{hasFilters ? "No orders match your search or filters." : "No orders yet."}</p>
            {hasFilters ? (
              <button
                type="button"
                className="btn mt-3"
                onClick={() => {
                  setQ("");
                  setStatus("all");
                }}
              >
                Clear search and filters
              </button>
            ) : (
              <p className="text-muted mt-1 text-sm">New orders appear here automatically.</p>
            )}
          </div>
        ) : list ? (
          <>
            {listPhase === "stale" ? (
              <p className="text-danger mb-2 text-sm" role="alert">
                Could not refresh the list. Showing the last good data.
              </p>
            ) : null}
            <OrderList orders={list.orders} selectedId={detail?.order?.id} onOpen={openOrder} />
          </>
        ) : null}
      </section>

      <nav className="flex items-center justify-between gap-3" aria-label="Pages">
        <button
          type="button"
          className="btn"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Previous
        </button>
        <p className="text-muted text-sm">
          Page {page} of {totalPages} · {list?.total ?? 0} orders
        </p>
        <button
          type="button"
          className="btn"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </button>
      </nav>

      {detail ? (
        <OrderPanel
          detail={detail}
          fulfil={fulfil}
          onClose={closeOrder}
          onFulfil={onFulfil}
          onRetryLoad={() => openOrder(detail.order)}
        />
      ) : null}
    </div>
  );
}
