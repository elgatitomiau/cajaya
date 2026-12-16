"use client";

import { ArrowRight, CheckCircle2, FileText, Volume2 } from "lucide-react";
import { formatMXN, formatStatementDateTime } from "@/lib/format";
import type { TransactionRecord } from "@/lib/types";

interface PaymentSuccessOverlayProps {
  transaction: TransactionRecord;
  hiddenForPrint?: boolean;
  onReplayVoice: () => void;
  onOpenReceipt: () => void;
  onDone: () => void;
}

export function PaymentSuccessOverlay({
  transaction,
  hiddenForPrint = false,
  onReplayVoice,
  onOpenReceipt,
  onDone,
}: PaymentSuccessOverlayProps) {
  return (
    <div
      className={`${
        hiddenForPrint ? "no-print " : ""
      }fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#00A86B] p-6 text-white`}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="payment-success-title"
    >
      <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/20 ring-8 ring-white/15">
          <CheckCircle2 className="h-12 w-12 text-white" strokeWidth={2.5} />
        </div>

        <p className="mt-6 text-xs font-bold tracking-widest text-emerald-50 uppercase">
          Pago liquidado · 0% comisión
        </p>

        <h2
          id="payment-success-title"
          className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl"
        >
          ¡Pago recibido!
        </h2>

        <p className="mt-4 text-5xl font-extrabold tracking-tight tabular-nums sm:text-6xl">
          {formatMXN(transaction.amount)}
        </p>

        <p className="mt-2 text-base font-semibold text-emerald-50">
          {transaction.concept || "Cobro en mostrador"}
        </p>

        {/* Tarjeta de folio SPEI / CoDi */}
        <div className="mt-7 w-full rounded-2xl border border-white/25 bg-white/12 p-5 text-left">
          <div className="flex items-center justify-between border-b border-white/20 pb-3">
            <span className="text-xs font-bold text-emerald-50 uppercase">
              Folio de rastreo CoDi
            </span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">
              Liquidado
            </span>
          </div>
          <p className="mt-2.5 break-all text-lg font-bold tracking-tight text-white tabular-nums">
            {transaction.folio ?? transaction.numRef}
          </p>
          <p className="mt-1 text-xs text-emerald-50 tabular-nums">
            {formatStatementDateTime(transaction.paidAt ?? transaction.createdAt)}
          </p>
        </div>

        {/* Acciones */}
        <div className="mt-7 flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={onDone}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-4 text-base font-extrabold text-[#0A2540] transition hover:bg-emerald-50 active:scale-[0.98]"
          >
            Nuevo cobro
            <ArrowRight className="h-5 w-5" />
          </button>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={onOpenReceipt}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/15 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/25 active:scale-[0.98]"
            >
              <FileText className="h-4 w-4" />
              Comprobante / PDF
            </button>

            <button
              type="button"
              onClick={onReplayVoice}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/20 active:scale-[0.98]"
            >
              <Volume2 className="h-4 w-4" />
              Probar audio nuevamente
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
