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
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 active:scale-95 disabled:opacity-50"
            >
              +${chip}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={onClear}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 active:scale-95 disabled:opacity-50"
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
                className="flex h-16 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-700 shadow-xs transition hover:bg-slate-200 active:scale-95 disabled:opacity-50 sm:h-[72px]"
              >
                <Delete className="h-6 w-6" />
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
                className="flex h-16 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-2xl font-bold text-slate-800 shadow-xs transition hover:bg-slate-100 active:scale-95 disabled:opacity-50 sm:h-[72px]"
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
              className="flex h-16 items-center justify-center rounded-2xl border border-slate-200 bg-white text-2xl font-bold text-slate-900 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 active:scale-95 disabled:opacity-50 sm:h-[72px] sm:text-[26px]"
            >
              {key}
            </button>
          );
        })}
      </div>
    </div>
  );
}
