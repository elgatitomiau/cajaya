"use client";

import { CheckCircle2, Volume2, ArrowRight } from "lucide-react";
import { formatMXN, formatMexicoTime } from "@/lib/format";
import type { TransactionRecord } from "@/lib/types";

interface PaymentSuccessOverlayProps {
  transaction: TransactionRecord;
  onReplayVoice: () => void;
  onDone: () => void;
}

export function PaymentSuccessOverlay({
  transaction,
  onReplayVoice,
  onDone,
}: PaymentSuccessOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-emerald-600 p-6 text-white"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="payment-success-title"
    >
      <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white/20 ring-8 ring-white/15">
          <CheckCircle2 className="h-14 w-14 text-white" strokeWidth={2.5} />
        </div>

        <p className="mt-6 text-sm font-bold tracking-widest text-emerald-100 uppercase">
          Cobro verificado · 0% comisión
        </p>

        <h2
          id="payment-success-title"
          className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl"
        >
          ¡Pago recibido!
        </h2>

        <p className="mt-4 font-mono text-5xl font-extrabold tracking-tight tabular-nums sm:text-6xl">
          {formatMXN(transaction.amount)}
        </p>

        <p className="mt-2 text-base font-medium text-emerald-50">
          {transaction.concept}
        </p>

        {/* Tarjeta de folio SPEI / CoDi */}
        <div className="mt-7 w-full rounded-3xl border border-white/25 bg-white/12 p-5 text-left backdrop-blur-sm">
          <div className="flex items-center justify-between border-b border-white/15 pb-3">
            <span className="text-xs font-semibold text-emerald-100 uppercase">
              Folio de rastreo SPEI / CoDi
            </span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">
              PAGADO
            </span>
          </div>
          <p className="mt-2.5 break-all font-mono text-lg font-bold tracking-wide text-white">
            {transaction.folio ?? transaction.numRef}
          </p>
          <p className="mt-1 text-xs text-emerald-100">
            Hora de liquidación:{" "}
            {formatMexicoTime(transaction.paidAt ?? transaction.createdAt)} hrs
          </p>
        </div>

        {/* Acciones */}
        <div className="mt-7 flex w-full flex-col gap-3">
          <button
            type="button"
            onClick={onDone}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-base font-extrabold text-emerald-800 shadow-lg transition hover:bg-emerald-50 active:scale-[0.98]"
          >
            Nuevo cobro
            <ArrowRight className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onReplayVoice}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 active:scale-[0.98]"
          >
            <Volume2 className="h-4 w-4" />
            Repetir alerta de voz
          </button>
        </div>
      </div>
    </div>
  );
}
