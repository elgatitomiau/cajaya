"use client";

import { CheckCircle2, Printer, X } from "lucide-react";
import { formatMerchantDestination } from "@/lib/clientStorage";
import { formatMXN, formatStatementDateTime } from "@/lib/format";
import type { MerchantProfile, TransactionRecord } from "@/lib/types";

interface PaymentReceiptModalProps {
  transaction: TransactionRecord;
  merchant: MerchantProfile;
  onClose: () => void;
}

export function PaymentReceiptModal({
  transaction,
  merchant,
  onClose,
}: PaymentReceiptModalProps) {
  const destinationLabel = formatMerchantDestination(merchant);
  const reference = transaction.folio ?? transaction.numRef;
  const formattedDate = formatStatementDateTime(
    transaction.paidAt ?? transaction.createdAt
  );

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#0A2540]/85 p-4 backdrop-blur-xs sm:p-6 print:static print:inset-auto print:block print:overflow-visible print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white text-[#0A2540] print:max-w-md print:border print:border-[#E2E8F0]">
        {/* Cabecera del comprobante */}
        <div className="flex items-start justify-between border-b border-[#E2E8F0] bg-[#F5F7FA] px-6 py-5 print:bg-white">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#00A86B] uppercase">
              CajaYa · Recibo oficial
            </p>
            <h2
              id="receipt-modal-title"
              className="mt-1 text-lg font-extrabold tracking-tight text-[#0A2540]"
            >
              Comprobante de Pago CoDi
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-slate-600">
              {merchant.businessName}
              {destinationLabel ? ` · ${destinationLabel}` : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="no-print rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200/70 hover:text-[#0A2540]"
            aria-label="Cerrar comprobante"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Importe pagado */}
        <div className="border-b border-dashed border-[#E2E8F0] px-6 py-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#00A86B]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Liquidado
          </span>

          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A2540] tabular-nums sm:text-4xl">
            {formatMXN(transaction.amount)} MXN
          </p>
          <p className="mt-1 text-xs font-semibold text-[#00A86B]">
            {formatMXN(transaction.amount)} MXN · Liquidado
          </p>
        </div>

        {/* Detalle de la operación */}
        <dl className="space-y-3 px-6 py-5 text-xs">
          <div className="flex items-start justify-between gap-4">
            <dt className="font-semibold text-slate-500">Negocio</dt>
            <dd className="text-right font-bold text-[#0A2540]">
              {merchant.businessName}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-4">
            <dt className="font-semibold text-slate-500">Concepto</dt>
            <dd className="text-right font-bold text-[#0A2540]">
              {transaction.concept || "Cobro en mostrador"}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-4">
            <dt className="font-semibold text-slate-500">Fecha y hora local</dt>
            <dd className="text-right font-bold text-[#0A2540] tabular-nums">
              {formattedDate}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-4">
            <dt className="font-semibold text-slate-500">Folio / Ref. CoDi</dt>
            <dd className="max-w-[220px] break-all text-right font-bold text-[#0A2540] tabular-nums">
              {reference}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-4 border-t border-[#E2E8F0] pt-3">
            <dt className="font-semibold text-slate-500">Comisión aplicada</dt>
            <dd className="text-right font-extrabold text-[#00A86B] tabular-nums">
              $0.00 MXN (0%)
            </dd>
          </div>
        </dl>

        {/* Acciones de impresión */}
        <div className="no-print grid grid-cols-2 gap-2.5 border-t border-[#E2E8F0] bg-[#F5F7FA] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E2E8F0] bg-white py-2.5 text-xs font-bold text-[#0A2540] transition hover:bg-slate-50"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00A86B] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#00945E]"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir / Guardar PDF
          </button>
        </div>
      </div>
    </div>
  );
}
