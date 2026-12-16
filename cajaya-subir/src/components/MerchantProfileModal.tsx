"use client";

import { useState } from "react";
import { Building2, CheckCircle2, Printer, Store, X } from "lucide-react";
import {
  DEFAULT_MERCHANT_PROFILE,
  formatMerchantDestination,
} from "@/lib/clientStorage";
import type { MerchantProfile } from "@/lib/types";

interface MerchantProfileModalProps {
  initialProfile: MerchantProfile;
  onSave: (profile: MerchantProfile) => void;
  onClose: () => void;
}

const BANK_SUGGESTIONS = [
  "BBVA",
  "Banorte",
  "Santander",
  "Nu",
  "Mercado Pago",
  "Citibanamex",
];

export function MerchantProfileModal({
  initialProfile,
  onSave,
  onClose,
}: MerchantProfileModalProps) {
  const [businessName, setBusinessName] = useState<string>(
    initialProfile.businessName === DEFAULT_MERCHANT_PROFILE.businessName
      ? ""
      : initialProfile.businessName
  );
  const [bankName, setBankName] = useState<string>(initialProfile.bankName);
  const [clabeLast4, setClabeLast4] = useState<string>(
    initialProfile.clabeLast4
  );

  const previewProfile: MerchantProfile = {
    businessName: businessName.trim() || DEFAULT_MERCHANT_PROFILE.businessName,
    bankName: bankName.trim(),
    clabeLast4: clabeLast4.replace(/\D/g, "").slice(0, 4),
  };

  const previewDestination = formatMerchantDestination(previewProfile);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(previewProfile);
  };

  const handlePrintCounterSign = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0A2540]/80 p-4 backdrop-blur-xs print:static print:inset-auto print:block print:overflow-visible print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="merchant-modal-title"
    >
      {/* Cuadro interactivo de configuración (oculto al imprimir el letrero) */}
      <div className="no-print w-full max-w-md overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white text-[#0A2540]">
        {/* Encabezado */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F5F7FA] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0A2540] text-white">
              <Store className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="merchant-modal-title"
                className="text-base font-extrabold text-[#0A2540]"
              >
                Configurar negocio
              </h2>
              <p className="text-xs text-slate-500">
                Personaliza tu mostrador y cuenta destino
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200/70 hover:text-[#0A2540]"
            aria-label="Cerrar configuración"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Nombre del negocio */}
          <div>
            <label
              htmlFor="merchant-name-input"
              className="mb-1.5 block text-xs font-bold text-[#0A2540]"
            >
              Nombre del negocio
            </label>
            <input
              id="merchant-name-input"
              type="text"
              maxLength={50}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Mostrador Principal"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3.5 py-2.5 text-sm font-semibold text-[#0A2540] placeholder:text-slate-400 focus:border-[#0A2540] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Banco destino */}
          <div>
            <label
              htmlFor="merchant-bank-input"
              className="mb-1.5 block text-xs font-bold text-[#0A2540]"
            >
              Banco destino (opcional)
            </label>
            <input
              id="merchant-bank-input"
              type="text"
              maxLength={30}
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Ej. BBVA, Banorte, Nu..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3.5 py-2.5 text-sm font-semibold text-[#0A2540] placeholder:text-slate-400 focus:border-[#0A2540] focus:bg-white focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {BANK_SUGGESTIONS.map((bank) => (
                <button
                  key={bank}
                  type="button"
                  onClick={() => setBankName(bank)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    bankName === bank
                      ? "border-[#0A2540] bg-[#0A2540] text-white"
                      : "border-[#E2E8F0] bg-[#F5F7FA] text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {bank}
                </button>
              ))}
            </div>
          </div>

          {/* Últimos 4 dígitos CLABE */}
          <div>
            <label
              htmlFor="merchant-clabe-input"
              className="mb-1.5 block text-xs font-bold text-[#0A2540]"
            >
              Últimos 4 dígitos CLABE (opcional)
            </label>
            <input
              id="merchant-clabe-input"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={clabeLast4}
              onChange={(e) =>
                setClabeLast4(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              placeholder="Ej. 4821"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3.5 py-2.5 text-sm font-semibold text-[#0A2540] tabular-nums placeholder:text-slate-400 focus:border-[#0A2540] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Vista previa de liquidación */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3.5">
            <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Vista previa en mostrador y estado de cuenta
            </p>
            <div className="mt-1.5 flex items-center gap-2 text-sm font-bold text-[#0A2540]">
              <Building2 className="h-4 w-4 text-[#00A86B]" />
              <span>
                {previewProfile.businessName}
                {previewDestination ? ` · ${previewDestination}` : ""}
              </span>
            </div>
          </div>

          {/* Acciones */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8F0] bg-white py-2.5 text-sm font-bold text-[#0A2540] transition hover:bg-[#F5F7FA]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#00A86B] py-2.5 text-sm font-extrabold text-white transition hover:bg-[#00945E] active:scale-[0.99]"
            >
              Guardar perfil
            </button>
          </div>
        </form>

        {/* Pie del modal para imprimir letrero de mostrador */}
        <div className="border-t border-[#E2E8F0] bg-[#F5F7FA] px-5 py-3.5">
          <button
            type="button"
            onClick={handlePrintCounterSign}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white py-2.5 text-xs font-bold text-[#0A2540] transition hover:bg-slate-50 active:scale-[0.99]"
          >
            <Printer className="h-4 w-4 text-[#0A2540]" />
            Imprimir letrero de mostrador
          </button>
        </div>
      </div>

      {/* Letrero limpio de marca para mostrador al imprimir (sin QR de un solo uso) */}
      <div className="hidden print:mx-auto print:block print:w-full print:max-w-lg print:overflow-hidden print:rounded-2xl print:border-2 print:border-[#0A2540] print:bg-white print:text-[#0A2540]">
        <div className="border-b-2 border-[#0A2540] bg-[#0A2540] px-8 py-6 text-center text-white">
          <p className="text-xs font-bold tracking-widest text-[#00A86B] uppercase">
            Pago digital instantáneo
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
            {previewProfile.businessName}
          </h2>
          {previewDestination && (
            <p className="mt-1.5 text-xs font-semibold text-slate-200">
              Cuenta destino: {previewDestination}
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
