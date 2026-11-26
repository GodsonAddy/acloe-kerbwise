"use client";

import { useEffect, useRef, useState } from "react";
import { formatDateTime, formatMoney } from "@/lib/format";
import { canFulfil, fulfilBlockReason } from "@/lib/order-rules";
import StatusBadge from "./StatusBadge";

const CHANNELS = { web: "Website", whatsapp: "WhatsApp", pos: "Till" };
const FOCUSABLE =
  'button:not(:disabled), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function OrderPanel({
  detail,
  fulfil,
  onClose,
  onFulfil,
  onRetryLoad,
}) {
  const { order, phase } = detail;
  const [armed, setArmed] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    panelRef.current?.querySelector("[data-autofocus]")?.focus();
  }, []);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);

  const [prevFulfilPhase, setPrevFulfilPhase] = useState(fulfil.phase);
  if (fulfil.phase !== prevFulfilPhase) {
    setPrevFulfilPhase(fulfil.phase);
    if (fulfil.phase !== "idle") setArmed(false);
  }

  function onKeyDown(e) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;
    const items = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter(
      (el) => el.offsetParent !== null
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  const fulfiable = canFulfil(order);
  const blockReason = fulfilBlockReason(order);

  return (
    <>
      <div className="panel-backdrop hidden sm:block" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="panel-title"
        className="panel-sheet"
        onKeyDown={onKeyDown}
      >
        <header className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h2 id="panel-title" className="text-xl font-semibold tracking-tight">
            Order #{order.number}
          </h2>
          <button
            type="button"
            data-autofocus
            onClick={onClose}
            aria-label="Close order"
            className="btn ml-auto min-h-0! px-3! py-2!"
          >
            Close
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} large />
            <span className="text-muted text-sm">
              {CHANNELS[order.channel] ?? order.channel} ·{" "}
              {formatDateTime(order.createdAt)}
            </span>
          </div>
          <p className="mt-2 text-lg font-medium">{order.customerName}</p>

          <section aria-labelledby="items-heading" className="mt-5">
            <h3 id="items-heading" className="text-muted text-sm font-semibold uppercase tracking-wide">
              Items
            </h3>
            {phase === "loading" ? (
              <div className="mt-2 flex flex-col gap-2" aria-label="Loading items">
                <div className="skeleton-row" />
                <div className="skeleton-row" />
              </div>
            ) : phase === "error" ? (
              <div className="mt-2">
                <p className="text-danger text-sm">{detail.message}</p>
                <button type="button" className="btn mt-2" onClick={onRetryLoad}>
                  Retry
                </button>
              </div>
            ) : (
              <ul className="mt-1 divide-y divide-border">
                {(order.lines ?? []).map((line, i) => (
                  <li key={`${line.name}-${i}`} className="flex items-baseline gap-3 py-2">
                    <span className="text-muted w-8 shrink-0 text-right tabular-nums">
                      {line.qty}&times;
                    </span>
                    <span className="min-w-0 flex-1">{line.name}</span>
                    <span className="tabular-nums">{formatMoney(line.lineTotal)}</span>
                  </li>
                ))}
                <li className="flex items-baseline gap-3 py-2 font-semibold">
                  <span className="min-w-0 flex-1">
                    Total · {order.itemCount} item{order.itemCount === 1 ? "" : "s"}
                  </span>
                  <span className="tabular-nums">{formatMoney(order.total)}</span>
                </li>
              </ul>
            )}
          </section>

          <section aria-labelledby="address-heading" className="mt-5">
            <h3 id="address-heading" className="text-muted text-sm font-semibold uppercase tracking-wide">
              Deliver to
            </h3>
            {order.address ? (
              <p className="mt-1">
                {order.address.line1}
                <br />
                {order.address.area}
              </p>
            ) : (
              <p className="text-muted mt-1">Till order, no delivery address</p>
            )}
          </section>

          {order.notes ? (
            <section aria-labelledby="notes-heading" className="mt-5">
              <h3 id="notes-heading" className="text-muted text-sm font-semibold uppercase tracking-wide">
                Order notes
              </h3>
              <p className="mt-1 whitespace-pre-wrap">{order.notes}</p>
            </section>
          ) : null}
        </div>

        <footer className="border-t border-border px-4 py-3 sm:px-5">
          {fulfil.message ? (
            <p
              className={`mb-2 rounded-md px-3 py-2 text-sm ${
                fulfil.phase === "done"
                  ? "badge-fulfilled"
                  : "text-danger bg-surface-2"
              }`}
              role={fulfil.phase === "done" ? "status" : "alert"}
            >
              {fulfil.message}
            </p>
          ) : null}
          {fulfiable ? (
            <button
              type="button"
              className={`btn w-full ${armed ? "btn-armed" : "btn-primary"}`}
              disabled={fulfil.phase === "pending"}
              onClick={() => {
                if (armed) onFulfil();
                else setArmed(true);
              }}
            >
              {fulfil.phase === "pending"
                ? "Marking fulfilled…"
                : armed
                  ? "Tap again to confirm"
                  : "Mark fulfilled"}
            </button>
          ) : (
            <div>
              <button type="button" className="btn w-full" disabled>
                Mark fulfilled
              </button>
              <p className="text-muted mt-1.5 text-sm">{blockReason}</p>
            </div>
          )}
        </footer>
      </div>
    </>
  );
}
