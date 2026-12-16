"use client";

import { QRCodeSVG } from "qrcode.react";
import { Printer, QrCode, Smartphone, X } from "lucide-react";
import { formatMerchantDestination } from "@/lib/clientStorage";
import { formatMXN } from "@/lib/format";
import type { CreateChargeResponse, MerchantProfile } from "@/lib/types";

interface QrPaymentModalProps {
  charge: CreateChargeResponse;
  merchant: MerchantProfile;
  onDismiss: () => void;
  onCancelCharge: () => void;
}

export function QrPaymentModal({
  charge,
  merchant,
  onDismiss,
  onCancelCharge,
}: QrPaymentModalProps) {
  const destinationLabel = formatMerchantDestination(merchant);

  const handleSavePdf = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-center overflow-y-auto bg-[#0A2540]/85 p-4 backdrop-blur-xs sm:p-6 print:static print:inset-auto print:block print:overflow-visible print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="mx-auto flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white text-[#0A2540] print:max-w-md print:border print:border-[#E2E8F0]">
        {/* Encabezado bancario */}
        <div className="flex items-center justify-between bg-[#0A2540] px-5 py-4 text-white print:border-b print:border-[#E2E8F0] print:bg-white print:text-[#0A2540]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#00A86B] print:border print:border-[#E2E8F0] print:bg-[#F5F7FA]">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-wider text-[#00A86B] uppercase">
                {merchant.businessName}
                {destinationLabel ? ` · ${destinationLabel}` : ""}
              </p>
              <h2
                id="qr-modal-title"
                className="text-base font-bold leading-tight"
              >
                Escanea para pagar con CoDi
              </h2>
              <p className="text-xs text-slate-300 print:text-slate-500">
                Sin comisiones · Confirmación automática
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="no-print rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Cerrar ventana QR y mantener pendiente"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cuerpo con total tabular y código QR */}
        <div className="flex flex-col items-center px-6 py-6 text-center">
          <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Total a pagar
          </p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight text-[#0A2540] tabular-nums sm:text-5xl">
            {formatMXN(charge.amount)} MXN
          </p>
          <p className="mt-1.5 text-sm font-semibold text-slate-600">
            {charge.concept || "Cobro en mostrador"}
          </p>

          {/* Marco de alto contraste para el QR */}
          <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-4">
            {charge.qrImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={charge.qrImage}
                alt="Código QR CoDi para pagar"
                className="h-64 w-64 object-contain"
              />
            ) : charge.qrString ? (
              <QRCodeSVG
                value={charge.qrString}
                size={256}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#0A2540"
                includeMargin={false}
              />
            ) : (
              <div className="flex h-64 w-64 items-center justify-center rounded-xl bg-[#F5F7FA] p-4 text-sm text-slate-500">
                No se recibió contenido QR para mostrar.
              </div>
            )}
          </div>

          {/* Instrucciones bancarias en México */}
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-4 py-3 text-left">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[#00A86B]" />
            <p className="text-xs leading-relaxed text-slate-600">
              Abre tu aplicación bancaria en México: BBVA, Santander, Banorte,
              Citibanamex, Nu, Mercado Pago u otra, entra a{" "}
              <span className="font-bold text-[#0A2540]">Pagar con CoDi</span> y
              escanea este código
            </p>
          </div>

          {/* Indicador de estado en vivo */}
          <div className="mt-4 flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 print:border-[#E2E8F0] print:bg-[#F5F7FA]">
            <div className="flex items-center gap-2.5">
              <span className="no-print relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00A86B] opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#00A86B]" />
              </span>
              <span className="text-xs font-bold text-[#0A2540]">
                <span className="print:hidden">
                  Esperando confirmación del banco...
                </span>
                <span className="hidden print:inline">
                  Cobro CoDi · 0% comisión
                </span>
              </span>
            </div>
            <span className="text-xs font-bold text-[#00A86B] tabular-nums print:text-[#0A2540]">
              Ref. {charge.numRef}
            </span>
          </div>
        </div>

        {/* Acciones del modal */}
        <div className="no-print space-y-2.5 border-t border-[#E2E8F0] bg-[#F5F7FA] px-6 py-4">
          <button
            type="button"
            onClick={handleSavePdf}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white py-2.5 text-xs font-bold text-[#0A2540] transition hover:bg-slate-50 active:scale-[0.99] sm:text-sm"
          >
            <Printer className="h-4 w-4 text-[#0A2540]" />
            Guardar QR (PDF)
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-xl border border-[#E2E8F0] bg-white py-2.5 text-xs font-bold text-[#0A2540] transition hover:bg-slate-50 active:scale-[0.99] sm:text-sm"
            >
              Mantener pendiente
            </button>
            <button
              type="button"
              onClick={onCancelCharge}
              className="rounded-xl border border-rose-200 bg-white py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50 active:scale-[0.99] sm:text-sm"
            >
              Cancelar cobro
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
