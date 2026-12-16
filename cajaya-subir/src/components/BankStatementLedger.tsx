"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  PiggyBank,
  Printer,
  QrCode,
  Receipt,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { formatMerchantDestination } from "@/lib/clientStorage";
import {
  TIME_RANGE_OPTIONS,
  buildBankStatementCsv,
  filterTransactions,
  formatCurrentLocalDate,
  formatMXN,
  formatSelectedDateLabel,
  formatStatementDateTime,
  toLocalDateKey,
} from "@/lib/format";
import type {
  MerchantProfile,
  TimeRangeFilter,
  TransactionRecord,
} from "@/lib/types";

interface BankStatementLedgerProps {
  transactions: TransactionRecord[];
  merchant: MerchantProfile;
  hydrated: boolean;
  isHiddenForPrint?: boolean;
  onViewQr: (tx: TransactionRecord) => void;
  onCancelPending: (tx: TransactionRecord) => void;
  onOpenReceipt: (tx: TransactionRecord) => void;
}

export function BankStatementLedger({
  transactions,
  merchant,
  hydrated,
  isHiddenForPrint = false,
  onViewQr,
  onCancelPending,
  onOpenReceipt,
}: BankStatementLedgerProps) {
  const [selectedRange, setSelectedRange] = useState<TimeRangeFilter>("hoy");
  const [exactDate, setExactDate] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const hasActiveFilters = exactDate.trim() !== "" || searchQuery.trim() !== "";
  const destinationLabel = formatMerchantDestination(merchant);

  const filteredTransactions = useMemo(
    () =>
      filterTransactions({
        transactions,
        range: selectedRange,
        exactDate,
        searchQuery,
      }),
    [transactions, selectedRange, exactDate, searchQuery]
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

  const terminalSavings = useMemo(
    () => Math.round(totalCollected * 0.036 * 100) / 100,
    [totalCollected]
  );

  const localDateLabel = useMemo(() => {
    if (!hydrated) return "";
    return formatCurrentLocalDate();
  }, [hydrated]);

  const activePeriodLabel = useMemo(() => {
    if (exactDate.trim()) {
      return formatSelectedDateLabel(exactDate.trim());
    }
    return (
      TIME_RANGE_OPTIONS.find((opt) => opt.value === selectedRange)?.label ??
      "Hoy"
    );
  }, [exactDate, selectedRange]);

  const handleSelectRange = (range: TimeRangeFilter) => {
    setExactDate("");
    setSelectedRange(range);
  };

  const handleClearFilters = () => {
    setExactDate("");
    setSearchQuery("");
  };

  const handleExportCsv = () => {
    if (filteredTransactions.length === 0) return;
    const csvContent = buildBankStatementCsv(
      filteredTransactions,
      merchant.businessName
    );
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const dateStamp =
      exactDate.trim() || toLocalDateKey(new Date().toISOString()) || "corte";
    const link = document.createElement("a");
    link.href = url;
    link.download = `cajaya-estado-cuenta-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintCut = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <section
      aria-labelledby="estado-cuenta-heading"
      className={`${
        isHiddenForPrint ? "no-print " : ""
      }rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6`}
    >
      {/* Encabezado del estado de cuenta y acciones de exportación */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <h2
            id="estado-cuenta-heading"
            className="text-lg font-extrabold tracking-tight text-[#0A2540]"
          >
            Estado de Cuenta y Movimientos
          </h2>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            <span className="capitalize">
              {localDateLabel || "Actualizando fecha local..."}
            </span>
            {" · "}
            <span className="font-semibold text-[#0A2540]">
              {merchant.businessName}
            </span>
            {destinationLabel ? ` · Liquidación a ${destinationLabel}` : ""}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#0A2540] transition hover:border-slate-300 hover:bg-slate-200/60 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={handlePrintCut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2540] transition hover:bg-[#F5F7FA] active:scale-95"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir corte
          </button>
        </div>
      </div>

      {/* Barra de filtros por periodo */}
      <div
        className="no-print mt-4 flex items-center gap-1.5 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Filtrar movimientos por periodo"
      >
        {TIME_RANGE_OPTIONS.map((option) => {
          const isActive = !exactDate && selectedRange === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectRange(option.value)}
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

      {/* Selector de fecha exacta y buscador en tiempo real */}
      <div className="no-print mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-4">
          <label
            htmlFor="exact-date-filter"
            className="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-500 uppercase"
          >
            <Calendar className="h-3 w-3" />
            Fecha exacta
          </label>
          <input
            id="exact-date-filter"
            type="date"
            value={exactDate}
            onChange={(e) => setExactDate(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-2 text-xs font-semibold text-[#0A2540] tabular-nums focus:border-[#0A2540] focus:bg-white focus:outline-none"
          />
        </div>

        <div className={hasActiveFilters ? "sm:col-span-5" : "sm:col-span-8"}>
          <label
            htmlFor="ledger-search-input"
            className="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-500 uppercase"
          >
            <Search className="h-3 w-3" />
            Buscar movimiento
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              id="ledger-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por concepto, folio o monto..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] py-2 pr-3 pl-8.5 text-xs font-medium text-[#0A2540] placeholder:text-slate-400 focus:border-[#0A2540] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="sm:col-span-3">
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0A2540] transition hover:bg-[#F5F7FA] active:scale-95"
            >
              <X className="h-3.5 w-3.5" />
              Limpiar filtros
            </button>
          </div>
        )}
      </div>

      {/* Tarjetas KPI recalculadas por filtro activo */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Total recibido ({activePeriodLabel})
            </span>
            <Wallet className="h-4 w-4 shrink-0 text-[#00A86B]" />
          </div>
          <p className="mt-1.5 text-xl font-extrabold tracking-tight text-[#0A2540] tabular-nums sm:text-2xl">
            {formatMXN(totalCollected)}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 tabular-nums">
            $0.00 en comisiones
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Operaciones liquidadas
            </span>
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00A86B]" />
          </div>
          <p className="mt-1.5 text-xl font-extrabold tracking-tight text-[#0A2540] tabular-nums sm:text-2xl">
            {paidInPeriod.length}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 tabular-nums">
            {pendingInPeriod.length > 0
              ? `${pendingInPeriod.length} pendiente${
                  pendingInPeriod.length > 1 ? "s" : ""
                } de pago`
              : "Sin cobros pendientes"}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold tracking-wide text-[#0A2540] uppercase">
              Ahorro vs. terminal (3.6%)
            </span>
            <PiggyBank className="h-4 w-4 shrink-0 text-[#00A86B]" />
          </div>
          <p className="mt-1.5 text-xl font-extrabold tracking-tight text-[#00A86B] tabular-nums sm:text-2xl">
            {formatMXN(terminalSavings)}
          </p>
          <p className="mt-1 text-xs font-semibold text-[#00A86B]">
            Con 0% comisión CoDi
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
              {hasActiveFilters
                ? "No hay movimientos con los filtros actuales"
                : `Sin movimientos en ${activePeriodLabel.toLowerCase()}`}
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              {hasActiveFilters
                ? "Prueba con otra fecha, concepto o limpia los filtros para ver tus operaciones."
                : "Los cobros generados y pagos liquidados con CoDi aparecerán aquí con su folio y hora local."}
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
                  <li
                    key={tx.id}
                    className="px-4 py-3.5 transition hover:bg-[#F5F7FA]/60"
                  >
                    <div className="flex flex-col gap-2.5 sm:grid sm:grid-cols-12 sm:items-center sm:gap-3">
                      {/* Concepto y fecha local */}
                      <div className="col-span-5 min-w-0">
                        <p className="truncate text-sm font-bold text-[#0A2540]">
                          {tx.concept || "Cobro en mostrador"}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-slate-500 tabular-nums">
                          {formattedDate}
                        </p>
                      </div>

                      {/* Folio / Referencia CoDi */}
                      <div className="col-span-3 min-w-0">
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

                    {/* Acciones por estado: comprobante para liquidados, QR/cancelar para pendientes */}
                    {isPaid ? (
                      <div className="no-print mt-2.5 flex justify-end border-t border-slate-100 pt-2">
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(tx)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#0A2540] transition hover:border-slate-300 hover:bg-slate-200/60 active:scale-95"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#00A86B]" />
                          Comprobante / PDF
                        </button>
                      </div>
                    ) : (
                      <div className="no-print mt-2.5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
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
