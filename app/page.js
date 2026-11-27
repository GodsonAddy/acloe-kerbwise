import { Suspense } from "react";
import OrderDesk from "@/components/OrderDesk";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl px-3 py-4 sm:px-6 sm:py-6">
      <header className="mb-4 flex items-baseline justify-between gap-3 border-b border-border pb-3 sm:mb-6">
        <div>
          <p className="text-muted text-sm font-semibold uppercase tracking-widest">
            Kerbwise
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">Order desk</h1>
        </div>
        <p className="text-muted hidden text-sm sm:block">
          Fern &amp; Thistle · Hackney
        </p>
      </header>
      <Suspense>
        <OrderDesk />
      </Suspense>
    </main>
  );
}
