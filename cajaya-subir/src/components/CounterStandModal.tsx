"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Building2,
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
  const [pendingPrint, setPendingPrint] = useState<boolean>(false);
  const [loadedImageSrc, setLoadedImageSrc] = useState<string | null>(null);

  const destinationLabel = formatMerchantDestination(merchant);
  const parsedCustomAmount = Number.parseFloat(customAmount);
  const isCustomValid =
    Number.isFinite(parsedCustomAmount) && parsedCustomAmount >= 1;

  const isQrReady = Boolean(
    standCharge &&
      (standCharge.qrString ||
        (standCharge.qrImage && loadedImageSrc === standCharge.qrImage))
  );

  useEffect(() => {
    if (!pendingPrint || !isQrReady) return;

    let frame1 = 0;
    let frame2 = 0;
    let cancelled = false;

    frame1 = window.requestAnimationFrame(() => {
      frame2 = window.requestAnimationFrame(() => {
        if (cancelled) return;
        setPendingPrint(false);
        window.print();
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame1);
      window.cancelAnimationFrame(frame2);
    };
  }, [pendingPrint, isQrReady]);

  const handlePrintPoster = async () => {
    if (creating || pendingPrint) return;
    setLocalError(null);

    if (standCharge && (standCharge.qrString || standCharge.qrImage)) {
      setPendingPrint(true);
      return;
    }

    if (!isCustomValid) {
      setLocalError(
        "Ingresa un monto válido de al menos $1.00 MXN para generar e imprimir el cartel."
      );
      return;
    }

    const roundedAmount = Math.round(parsedCustomAmount * 100) / 100;
    const created = await onGenerateStandQr(roundedAmount, customConcept.trim());
    if (created && (created.qrString || created.qrImage)) {
      setPendingPrint(true);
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
      <div className="mx-auto flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white text-[#0A2540] print:max-w-none print:rounded-xl print:border print:border-[#E2E8F0]">
        {/* Cabecera del cartel */}
        <div className="flex items-center justify-between bg-[#0A2540] px-6 py-5 text-white print:border-b print:border-[#E2E8F0] print:bg-white print:text-[#0A2540]">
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
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 print:text-slate-600">
                <Building2 className="h-3.5 w-3.5 text-[#00A86B]" />
                Liquidación directa a {destinationLabel}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="no-print rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Cerrar cartel de mostrador"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Contenido principal del cartel */}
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
                    onLoad={() => setLoadedImageSrc(standCharge.qrImage)}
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

              <div className="mt-4 flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 print:border-[#E2E8F0] print:bg-[#F5F7FA]">
                <div className="flex items-center gap-2">
                  <span className="no-print relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00A86B] opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#00A86B]" />
                  </span>
                  <span className="text-xs font-bold text-[#0A2540]">
                    <span className="print:hidden">
                      Esperando pago del cliente...
                    </span>
                    <span className="hidden print:inline">
                      Pago directo CoDi · 0% comisión
                    </span>
                  </span>
                </div>
                <span className="text-xs font-bold text-[#00A86B] tabular-nums print:text-[#0A2540]">
                  Ref. {standCharge.numRef}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPendingPrint(false);
                  onResetStandQr();
                }}
                className="no-print mt-4 w-full rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] py-2.5 text-xs font-bold text-[#0A2540] transition hover:bg-slate-200/70"
              >
                Cambiar monto del cartel
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Vista instructiva para el cliente */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F5F7FA] p-5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#00A86B]">
                  <QrCode className="h-6 w-6" />
                </div>
                <h3 className="mt-3 text-base font-extrabold text-[#0A2540]">
                  Paga aquí sin comisiones con CoDi
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  1. Elige o ingresa el monto en el mostrador · 2. Abre tu app
                  bancaria en México · 3. Escanea el código QR para confirmar al
                  instante
                </p>
              </div>

              {/* Generación rápida en tableta de mostrador */}
              <div className="no-print space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left">
                <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Generar QR rápido en mostrador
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

          {/* Pie de confianza bancaria del cartel */}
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
        <div className="no-print flex items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F5F7FA] px-6 py-3.5">
          <button
            type="button"
            disabled={creating || pendingPrint}
            onClick={() => void handlePrintPoster()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0A2540] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {creating || pendingPrint ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Preparando QR...
              </>
            ) : (
              <>
                <Printer className="h-3.5 w-3.5" />
                Imprimir cartel
              </>
            )}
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
    </div>
  );
}
