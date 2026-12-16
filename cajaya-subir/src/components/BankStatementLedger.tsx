"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  QrCode,
  Receipt,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  TIME_RANGE_OPTIONS,
  filterTransactionsByRange,
  formatCurrentLocalDate,
  formatMXN,
  formatStatementDateTime,
} from "@/lib/format";
import type { TimeRangeFilter, TransactionRecord } from "@/lib/types";

interface BankStatementLedgerProps {
  transactions: TransactionRecord[];
  hydrated: boolean;
  onViewQr: (tx: TransactionRecord) => void;
  onCancelPending: (tx: TransactionRecord) => void;
}

export function BankStatementLedger({
  transactions,
  hydrated,
  onViewQr,
  onCancelPending,
}: BankStatementLedgerProps) {
  const [selectedRange, setSelectedRange] = useState<TimeRangeFilter>("hoy");

  const filteredTransactions = useMemo(
    () => filterTransactionsByRange(transactions, selectedRange),
    [transactions, selectedRange]
  );

  const paidInPeriod = useMemo(
    () => filteredTransactions.filter((tx) => tx.status === "PAGADO"),
    [filteredTransactions]
  );

  const pendingInPeriod = useMemo(
    () => filteredTransactions.filter((tx) => tx.status === "PENDIENTE"),
    [filteredTransactions]
  );

  const totalCollected = useMemo(() => {
    const sum = paidInPeriod.reduce((acc, tx) => acc + tx.amount, 0);
    return Math.round(sum * 100) / 100;
  }, [paidInPeriod]);

  const localDateLabel = useMemo(() => {
    if (!hydrated) return "";
    return formatCurrentLocalDate();
  }, [hydrated]);

  const selectedRangeLabel =
    TIME_RANGE_OPTIONS.find((opt) => opt.value === selectedRange)?.label ??
    "Hoy";

  return (
    <section
      aria-labelledby="estado-cuenta-heading"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6"
    >
      {/* Encabezado del estado de cuenta */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <h2
            id="estado-cuenta-heading"
            className="text-lg font-extrabold tracking-tight text-[#0A2540]"
          >
            Estado de Cuenta y Movimientos
          </h2>
          <p className="mt-0.5 text-xs font-medium capitalize text-slate-500">
            {localDateLabel || "Actualizando fecha local..."}
          </p>
        </div>

        <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-1 text-xs font-semibold text-[#0A2540]">
          Comisión CoDi: $0.00
        </span>
      </div>

      {/* Barra de filtros por periodo */}
      <div
        className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Filtrar movimientos por periodo"
      >
        {TIME_RANGE_OPTIONS.map((option) => {
          const isActive = selectedRange === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedRange(option.value)}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? "border-[#0A2540] bg-[#0A2540] text-white"
                  : "border-[#E2E8F0] bg-[#F5F7FA] text-slate-600 hover:border-slate-300 hover:text-[#0A2540]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {/* Tarjetas KPI recalculadas por rango */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Total recibido ({selectedRangeLabel})
            </span>
            <Wallet className="h-4 w-4 text-[#00A86B]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0A2540] tabular-nums sm:text-3xl">
            {formatMXN(totalCollected)}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 tabular-nums">
            $0.00 en comisiones bancarias
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Operaciones liquidadas
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#00A86B]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0A2540] tabular-nums sm:text-3xl">
            {paidInPeriod.length}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 tabular-nums">
            {pendingInPeriod.length > 0
              ? `${pendingInPeriod.length} cobro${
                  pendingInPeriod.length > 1 ? "s" : ""
                } pendiente${pendingInPeriod.length > 1 ? "s" : ""} de pago`
              : "Sin cobros pendientes en este periodo"}
          </p>
        </div>
      </div>

      {/* Tabla / listado de movimientos estilo bancario */}
      <div className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Detalle de movimientos
          </h3>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {filteredTransactions.length}{" "}
            {filteredTransactions.length === 1 ? "registro" : "registros"}
          </span>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F5F7FA]/60 px-4 py-9 text-center">
            <Receipt className="h-8 w-8 text-slate-300" />
            <p className="mt-2.5 text-sm font-bold text-[#0A2540]">
              Sin movimientos en {selectedRangeLabel.toLowerCase()}
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Los cobros generados y pagos liquidados con CoDi aparecerán aquí
              con su folio y hora local.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
            {/* Cabecera visible en pantallas medianas/grandes */}
            <div className="hidden grid-cols-12 gap-3 border-b border-[#E2E8F0] bg-[#F5F7FA] px-4 py-2.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase sm:grid">
              <div className="col-span-5">Concepto / Fecha</div>
              <div className="col-span-3">Folio / Ref. CoDi</div>
              <div className="col-span-2">Estatus</div>
              <div className="col-span-2 text-right">Importe</div>
            </div>

            <ul className="divide-y divide-[#E2E8F0] bg-white">
              {filteredTransactions.map((tx) => {
                const isPaid = tx.status === "PAGADO";
                const timestamp = isPaid ? tx.paidAt ?? tx.createdAt : tx.createdAt;
                const formattedDate = hydrated
                  ? formatStatementDateTime(timestamp)
                  : "";
                const referenceLabel = isPaid
                  ? tx.folio ?? tx.numRef
                  : tx.numRef;

                return (
                  <li key={tx.id} className="px-4 py-3.5 transition hover:bg-[#F5F7FA]/60">
                    <div className="flex flex-col gap-2.5 sm:grid sm:grid-cols-12 sm:items-center sm:gap-3">
                      {/* Concepto y fecha local */}
                      <div className="sm:col-span-5 min-w-0">
                        <p className="truncate text-sm font-bold text-[#0A2540]">
                          {tx.concept || "Cobro en mostrador"}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-slate-500 tabular-nums">
                          {formattedDate}
                        </p>
                      </div>

                      {/* Folio / Referencia CoDi */}
                      <div className="sm:col-span-3 min-w-0">
                        <span className="text-[11px] font-semibold text-slate-400 uppercase sm:hidden">
                          {isPaid ? "Folio: " : "Ref. CoDi: "}
                        </span>
                        <span
                          className="block truncate text-xs font-semibold text-slate-700 tabular-nums"
                          title={referenceLabel}
                        >
                          {referenceLabel}
                        </span>
                      </div>

                      {/* Estatus */}
                      <div className="flex items-center justify-between sm:col-span-4 sm:grid sm:grid-cols-4 sm:items-center sm:gap-2">
                        <div className="sm:col-span-2">
                          {isPaid ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#00A86B]">
                              <CheckCircle2 className="h-3 w-3" />
                              Liquidado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                              <Clock className="h-3 w-3" />
                              Pendiente
                            </span>
                          )}
                        </div>

                        {/* Monto alineado a la derecha */}
                        <div className="text-right sm:col-span-2">
                          <p
                            className={`text-sm font-extrabold tabular-nums ${
                              isPaid ? "text-[#00A86B]" : "text-[#0A2540]"
                            }`}
                          >
                            {isPaid ? `+${formatMXN(tx.amount)}` : formatMXN(tx.amount)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Acciones para cobros pendientes */}
                    {!isPaid && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                        <button
                          type="button"
                          onClick={() => onViewQr(tx)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#0A2540] bg-[#0A2540] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0A2540]/90 active:scale-95"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          Ver QR
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancelPending(tx)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:border-rose-200 hover:bg-rose-50 active:scale-95"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Cancelar
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
