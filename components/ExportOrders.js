import React from "react";





export default function ExportOrders(props) {
    const { handleExportFile, exportLoading } = props;

  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={() => handleExportFile()}
        disabled={exportLoading}
        className={`disabled:cursor-not-allowed disabled:opacity-55 text-sm cursor-pointer inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-[0.55rem] font-semibold border-accent-strong bg-accent-strong text-white enabled:hover:border-accent enabled:hover:bg-accent enabled:hover:text-[#06121f]`}
      >
        {exportLoading ? "Exporting..." : "Export Excel"}
      </button>
    </div>
  );
}