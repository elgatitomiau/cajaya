"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Loader2, QrCode, Smartphone, X } from "lucide-react";
import { formatMXN } from "@/lib/format";
import type { CreateChargeResponse } from "@/lib/types";

interface QrPaymentModalProps {
  charge: CreateChargeResponse;
  onClose: () => void;
  onSimulateSuccess?: () => Promise<void>;
}

export function QrPaymentModal({
  charge,
  onClose,
  onSimulateSuccess,
}: QrPaymentModalProps) {
  const [simulating, setSimulating] = useState(false);

  const handleSimulateClick = async () => {
    if (!onSimulateSuccess || simulating) return;
    setSimulating(true);
    try {
      await onSimulateSuccess();
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-slate-950/95 p-4 text-white backdrop-blur-sm sm:items-center sm:justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="mx-auto flex w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl">
        {/* Encabezado del modal */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 id="qr-modal-title" className="text-base font-bold leading-tight">
                Escanea para pagar con CoDi
              </h2>
              <p className="text-xs text-slate-300">
                Sin comisiones · Confirmación automática
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Cerrar código QR"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cuerpo con monto y QR */}
        <div className="flex flex-col items-center px-6 py-6 text-center">
          {charge.isDemo && (
            <span className="mb-3 inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              Modo Prueba activo · QR de demostración
            </span>
          )}

          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Total a pagar
          </p>
          <p className="mt-1 font-mono text-4xl font-extrabold tracking-tight text-slate-950 tabular-nums sm:text-5xl">
            {formatMXN(charge.amount)}
          </p>
          <p className="mt-1.5 text-sm font-medium text-slate-600">
            {charge.concept}
          </p>

          {/* Marco del código QR */}
          <div className="mt-5 rounded-3xl border-2 border-slate-200 bg-white p-4 shadow-sm">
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
                fgColor="#0B1220"
                includeMargin={false}
              />
            ) : (
              <div className="flex h-64 w-64 items-center justify-center rounded-2xl bg-slate-100 p-4 text-sm text-slate-500">
                No se recibió contenido QR para mostrar.
              </div>
            )}
          </div>

          {/* Instrucciones para el cliente */}
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-slate-50 px-4 py-3 text-left">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <p className="text-xs leading-relaxed text-slate-600">
              Abre tu aplicación bancaria en México (BBVA, Santander, Banorte,
              Citibanamex, Nu, Mercado Pago u otra), entra a{" "}
              <span className="font-semibold text-slate-900">Pagar con CoDi</span>{" "}
              y escanea este código.
            </p>
          </div>

          {/* Estado en tiempo real */}
          <div className="mt-4 flex w-full items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-600" />
              </span>
              <span className="text-xs font-semibold text-emerald-900">
                Esperando confirmación del banco...
              </span>
            </div>
            <span className="font-mono text-xs font-medium text-emerald-800">
              Ref. {charge.numRef}
            </span>
          </div>

          {/* Botón de simulación únicamente en Modo Prueba */}
          {charge.isDemo && onSimulateSuccess && (
            <button
              type="button"
              onClick={handleSimulateClick}
              disabled={simulating}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400 active:scale-[0.98] disabled:opacity-60"
            >
              {simulating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Confirmando webhook de prueba...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Simular pago recibido (Webhook)
                </>
              )}
            </button>
          )}
        </div>

        {/* Pie del modal */}
        <div className="border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.99]"
          >
            Cancelar cobro
          </button>
        </div>
      </div>
    </div>
  );
}
