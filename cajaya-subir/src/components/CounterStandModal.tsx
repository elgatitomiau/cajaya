"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Building2,
  CheckCircle2,
  Loader2,
  Printer,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { formatMerchantDestination } from "@/lib/clientStorage";
import { formatMXN } from "@/lib/format";
import type { CreateChargeResponse, MerchantProfile } from "@/lib/types";

interface CounterStandModalProps {
  merchant: MerchantProfile;
  standCharge: CreateChargeResponse | null;
  creating: boolean;
  errorMessage: string | null;
  initialAmount?: string;
  initialConcept?: string;
  onGenerateStandQr: (
    amount: number,
    concept: string
  ) => Promise<CreateChargeResponse | null>;
  onResetStandQr: () => void;
  onClose: () => void;
}

const STAND_AMOUNTS = [20, 50, 100, 200];

export function CounterStandModal({
  merchant,
  standCharge,
  creating,
  errorMessage,
  initialAmount = "50",
  initialConcept = "",
  onGenerateStandQr,
  onResetStandQr,
  onClose,
}: CounterStandModalProps) {
  const [customAmount, setCustomAmount] = useState<string>(initialAmount);
  const [customConcept, setCustomConcept] = useState<string>(initialConcept);
  const [localError, setLocalError] = useState<string | null>(null);

  const destinationLabel = formatMerchantDestination(merchant);
  const parsedCustomAmount = Number.parseFloat(customAmount);
  const isCustomValid =
    Number.isFinite(parsedCustomAmount) && parsedCustomAmount >= 1;

  const handlePrintSign = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const displayedError = localError ?? errorMessage;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0A2540]/90 p-4 backdrop-blur-xs sm:p-6 print:static print:inset-auto print:block print:overflow-visible print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="counter-stand-title"
    >
      {/* Vista interactiva en pantalla (tableta / mostrador). Oculta el QR de un solo uso al imprimir */}
      <div className="no-print mx-auto flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white text-[#0A2540]">
        {/* Cabecera del modo mostrador */}
        <div className="flex items-center justify-between bg-[#0A2540] px-6 py-5 text-white">
          <div>
            <p className="text-[11px] font-bold tracking-widest text-[#00A86B] uppercase">
              Cartel QR de Mostrador · CoDi 0% comisión
            </p>
            <h2
              id="counter-stand-title"
              className="mt-1 text-xl font-extrabold tracking-tight"
            >
              {merchant.businessName}
            </h2>
            {destinationLabel && (
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Building2 className="h-3.5 w-3.5 text-[#00A86B]" />
                Liquidación directa a {destinationLabel}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Cerrar cartel de mostrador"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cuerpo interactivo en pantalla */}
        <div className="p-6 text-center">
          {standCharge ? (
            <div className="flex flex-col items-center">
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Escanea y paga al instante
              </p>
              <p className="mt-1 text-4xl font-extrabold tracking-tight text-[#0A2540] tabular-nums">
                {formatMXN(standCharge.amount)} MXN
              </p>
              {standCharge.concept && (
                <p className="mt-1 text-sm font-semibold text-slate-600">
                  {standCharge.concept}
                </p>
              )}

              <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-4">
                {standCharge.qrImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={standCharge.qrImage}
                    alt="Código QR CoDi del mostrador"
                    className="h-64 w-64 object-contain"
                  />
                ) : standCharge.qrString ? (
                  <QRCodeSVG
                    value={standCharge.qrString}
                    size={256}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#0A2540"
                    includeMargin={false}
                  />
                ) : (
                  <div className="flex h-64 w-64 items-center justify-center rounded-xl bg-[#F5F7FA] p-4 text-xs text-slate-500">
                    No se recibió código QR escaneable.
                  </div>
                )}
              </div>

              <div className="mt-4 flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00A86B] opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#00A86B]" />
                  </span>
                  <span className="text-xs font-bold text-[#0A2540]">
                    Esperando pago del cliente...
                  </span>
                </div>
                <span className="text-xs font-bold text-[#00A86B] tabular-nums">
                  Ref. {standCharge.numRef}
                </span>
              </div>

              <button
                type="button"
                onClick={onResetStandQr}
                className="mt-4 w-full rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] py-2.5 text-xs font-bold text-[#0A2540] transition hover:bg-slate-200/70"
              >
                Cambiar monto del cobro
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Vista instructiva para tableta en mostrador */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F5F7FA] p-5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#00A86B]">
                  <QrCode className="h-6 w-6" />
                </div>
                <h3 className="mt-3 text-base font-extrabold text-[#0A2540]">
                  Paga aquí sin comisiones con CoDi
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  1. Elige o ingresa el monto en el mostrador · 2. Abre tu app
                  bancaria en México · 3. Escanea el QR dinámico en pantalla
                </p>
              </div>

              {/* Generación rápida en tableta de mostrador */}
              <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left">
                <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Generar QR dinámico en mostrador
                </p>

                <div className="grid grid-cols-4 gap-2">
                  {STAND_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={creating}
                      onClick={() => {
                        setLocalError(null);
                        setCustomAmount(String(amt));
                        void onGenerateStandQr(amt, customConcept.trim());
                      }}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] py-2.5 text-sm font-extrabold text-[#0A2540] tabular-nums transition hover:border-[#00A86B] hover:bg-emerald-50 active:scale-95 disabled:opacity-50"
                    >
                      ${amt}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={customAmount}
                    onChange={(e) => {
                      setLocalError(null);
                      setCustomAmount(e.target.value);
                    }}
                    placeholder="Monto MXN (mín. $1.00)"
                    disabled={creating}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-2.5 text-sm font-bold text-[#0A2540] tabular-nums focus:border-[#0A2540] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    maxLength={40}
                    value={customConcept}
                    onChange={(e) => setCustomConcept(e.target.value)}
                    placeholder="Concepto (opcional)"
                    disabled={creating}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-2.5 text-sm font-medium text-[#0A2540] placeholder:text-slate-400 focus:border-[#0A2540] focus:bg-white focus:outline-none"
                  />
                </div>

                {displayedError && (
                  <p className="text-xs font-semibold text-rose-700">
                    {displayedError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!isCustomValid || creating}
                  onClick={() => {
                    setLocalError(null);
                    void onGenerateStandQr(
                      Math.round(parsedCustomAmount * 100) / 100,
                      customConcept.trim()
                    );
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A86B] py-3 text-sm font-extrabold text-white transition hover:bg-[#00945E] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  {creating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generando código QR...
                    </>
                  ) : (
                    <>
                      <QrCode className="h-4 w-4" />
                      Mostrar QR por{" "}
                      {isCustomValid ? formatMXN(parsedCustomAmount) : "$0.00"}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Pie de confianza bancaria */}
          <div className="mt-4 flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-2.5">
            <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#00A86B]" />
            <p className="text-[11px] font-semibold text-slate-600">
              Compatible con cualquier app bancaria o billetera con CoDi en
              México (BBVA, Banorte, Santander, Citibanamex, Nu, Mercado Pago,
              HSBC y más).
            </p>
          </div>
        </div>

        {/* Barra inferior */}
        <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F5F7FA] px-6 py-3.5">
          <button
            type="button"
            onClick={handlePrintSign}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0A2540] transition hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir letrero
          </button>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 text-[11px] font-semibold text-slate-500 sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00A86B]" />
              CajaYa Mostrador
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#0A2540] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0A2540]/90"
            >
              Volver al cobrador
            </button>
          </div>
        </div>
      </div>

      {/* Letrero imprimible profesional (nunca imprime un QR dinámico de un solo uso) */}
      <div className="hidden print:mx-auto print:block print:w-full print:max-w-lg print:overflow-hidden print:rounded-2xl print:border-2 print:border-[#0A2540] print:bg-white print:text-[#0A2540]">
        <div className="border-b-2 border-[#0A2540] bg-[#0A2540] px-8 py-6 text-center text-white">
          <p className="text-xs font-bold tracking-widest text-[#00A86B] uppercase">
            Pago digital instantáneo
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
            {merchant.businessName}
          </h2>
          {destinationLabel && (
            <p className="mt-1.5 text-xs font-semibold text-slate-200">
              Cuenta destino: {destinationLabel}
            </p>
          )}
        </div>

        <div className="px-8 py-8 text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#00A86B] bg-emerald-50 px-4 py-1.5 text-xs font-extrabold text-[#00A86B] uppercase">
            <CheckCircle2 className="h-4 w-4" />
            0% comisiones · Sin efectivo
          </div>

          <h3 className="mt-5 text-3xl font-extrabold tracking-tight text-[#0A2540]">
            Aquí aceptamos CajaYa
          </h3>
          <p className="mt-2 text-base font-bold text-[#00A86B]">
            Paga con CoDi desde tu banco · 0% comisiones
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F5F7FA] p-5 text-left">
            <p className="text-xs font-bold text-[#0A2540]">
              1. Solicita tu cobro al cajero en mostrador.
            </p>
            <p className="text-xs font-bold text-[#0A2540]">
              2. Abre tu aplicación bancaria y selecciona{" "}
              <span className="underline">Pagar con CoDi</span>.
            </p>
            <p className="text-xs font-bold text-[#0A2540]">
              3. Escanea el código QR de la pantalla y escucha la confirmación
              al instante.
            </p>
          </div>

          <div className="mt-6 rounded-xl border border-[#E2E8F0] px-4 py-3">
            <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Bancos y billeteras compatibles en México
            </p>
            <p className="mt-1 text-sm font-extrabold text-[#0A2540]">
              BBVA · Banorte · Santander · Citibanamex · Nu · Mercado Pago ·
              HSBC y más
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
