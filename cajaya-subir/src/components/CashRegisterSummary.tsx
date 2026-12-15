"use client";

import { BadgeCheck, Receipt, ShieldCheck, Wallet } from "lucide-react";
import { formatMXN, formatMexicoTime } from "@/lib/format";
import type { DailySummary } from "@/lib/types";

interface CashRegisterSummaryProps {
  summary: DailySummary;
}

export function CashRegisterSummary({ summary }: CashRegisterSummaryProps) {
  return (
    <section
      aria-labelledby="corte-caja-heading"
      className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2
            id="corte-caja-heading"
            className="text-lg font-extrabold tracking-tight text-slate-950"
          >
            Corte de Caja
          </h2>
          <p className="text-xs font-medium capitalize text-slate-500">
            {summary.dateLabel} · Tiempo real
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
          <ShieldCheck className="h-3.5 w-3.5" />
          Sin capturas de WhatsApp
        </span>
      </div>

      {/* Indicadores del día */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">
              Total cobrado hoy
            </span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-950 tabular-nums sm:text-3xl">
            {formatMXN(summary.totalCollected)}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-600">
            {summary.paidCount === 1
              ? "1 cobro verificado"
              : `${summary.paidCount} cobros verificados`}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-900 uppercase">
              Comisiones pagadas
            </span>
            <BadgeCheck className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-emerald-800 tabular-nums sm:text-3xl">
            {formatMXN(summary.commissionsPaid)}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-700">
            0% comisión con CoDi directo a tu cuenta
          </p>
        </div>
      </div>

      {/* Historial en tiempo real */}
      <div className="mt-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Pagos verificados al instante
          </h3>
          {summary.pendingCount > 0 && (
            <span className="text-xs font-semibold text-amber-700">
              {summary.pendingCount} pendiente
              {summary.pendingCount > 1 ? "s" : ""}
            </span>
          )}
        </div>

        {summary.transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center">
            <Receipt className="h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">
              Aún no hay cobros verificados hoy
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Cobra en el mostrador y cada pago aparecerá aquí automáticamente
              con su folio bancario.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
            {summary.transactions.map((tx) => (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <BadgeCheck className="h-3.5 w-3.5" />
                    </span>
                    <p className="truncate text-sm font-bold text-slate-900">
                      {tx.concept}
                    </p>
                    {tx.isDemo && (
                      <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        PRUEBA
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 pl-7 text-xs text-slate-500">
                    <span>
                      {formatMexicoTime(tx.paidAt ?? tx.createdAt)} hrs
                    </span>
                    <span className="font-mono font-medium text-slate-700">
                      Folio: {tx.folio ?? tx.numRef}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="font-mono text-base font-extrabold text-emerald-700 tabular-nums">
                    +{formatMXN(tx.amount)}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-400">
                    PAGADO
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
