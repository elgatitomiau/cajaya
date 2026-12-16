"use client";

import { Delete, RotateCcw } from "lucide-react";

interface NumericKeypadProps {
  onDigit: (digit: string) => void;
  onDecimal: () => void;
  onBackspace: () => void;
  onClear: () => void;
  onQuickAdd: (value: number) => void;
  disabled?: boolean;
}

const KEYS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  ".",
  "0",
  "BACK",
] as const;

const QUICK_CHIPS = [20, 50, 100, 200];

export function NumericKeypad({
  onDigit,
  onDecimal,
  onBackspace,
  onClear,
  onQuickAdd,
  disabled = false,
}: NumericKeypadProps) {
  return (
    <div className="space-y-3">
      {/* Botones rápidos de montos frecuentes */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={disabled}
              onClick={() => onQuickAdd(chip)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#0A2540] tabular-nums transition hover:border-[#0A2540]/30 hover:bg-slate-200/70 active:scale-95 disabled:opacity-50"
            >
              +${chip}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={onClear}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 active:scale-95 disabled:opacity-50"
          aria-label="Limpiar monto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Limpiar
        </button>
      </div>

      {/* Teclado numérico táctil */}
      <div
        className="grid grid-cols-3 gap-2.5 sm:gap-3"
        role="group"
        aria-label="Teclado numérico de cobro"
      >
        {KEYS.map((key) => {
          if (key === "BACK") {
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={onBackspace}
                aria-label="Borrar último dígito"
                className="flex h-15 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] text-[#0A2540] transition hover:bg-slate-200/70 active:scale-95 disabled:opacity-50 sm:h-[68px]"
              >
                <Delete className="h-5 w-5" />
              </button>
            );
          }

          if (key === ".") {
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={onDecimal}
                aria-label="Punto decimal"
                className="flex h-15 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] text-2xl font-bold text-[#0A2540] tabular-nums transition hover:bg-slate-200/70 active:scale-95 disabled:opacity-50 sm:h-[68px]"
              >
                .
              </button>
            );
          }

          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => onDigit(key)}
              className="flex h-15 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-2xl font-bold text-[#0A2540] tabular-nums transition hover:border-slate-300 hover:bg-[#F5F7FA] active:scale-95 disabled:opacity-50 sm:h-[68px]"
            >
              {key}
            </button>
          );
        })}
      </div>
    </div>
  );
}
