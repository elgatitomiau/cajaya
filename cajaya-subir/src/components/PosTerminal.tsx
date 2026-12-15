"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  QrCode,
  Sparkles,
  Store,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatMXN } from "@/lib/format";
import { primeSoundbox, speakPaymentReceived } from "@/lib/soundbox";
import type {
  CreateChargeResponse,
  DailySummary,
  PaymentStatusResponse,
  TransactionRecord,
} from "@/lib/types";
import { CashRegisterSummary } from "./CashRegisterSummary";
import { NumericKeypad } from "./NumericKeypad";
import { PaymentSuccessOverlay } from "./PaymentSuccessOverlay";
import { QrPaymentModal } from "./QrPaymentModal";

interface PosTerminalProps {
  initialSummary: DailySummary;
}

const POLL_INTERVAL_MS = 2000;

export function PosTerminal({ initialSummary }: PosTerminalProps) {
  const [amountInput, setAmountInput] = useState<string>("0");
  const [concept, setConcept] = useState<string>("");
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);

  const [creatingCharge, setCreatingCharge] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showDemoHintInError, setShowDemoHintInError] = useState<boolean>(false);

  const [activeCharge, setActiveCharge] = useState<CreateChargeResponse | null>(
    null
  );
  const [paidTransaction, setPaidTransaction] =
    useState<TransactionRecord | null>(null);
  const [summary, setSummary] = useState<DailySummary>(initialSummary);

  const announcedIdsRef = useRef<Set<string>>(new Set());

  const numericAmount = useMemo(() => {
    const parsed = Number.parseFloat(amountInput);
    return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : 0;
  }, [amountInput]);

  const canCharge = numericAmount >= 1 && !creatingCharge;

  const handleDigit = useCallback((digit: string) => {
    setErrorMessage(null);
    setShowDemoHintInError(false);
    setAmountInput((prev) => {
      if (prev === "0") return digit;
      if (prev.includes(".")) {
        const [, decimals = ""] = prev.split(".");
        if (decimals.length >= 2) return prev;
      }
      if (prev.replace(".", "").length >= 7) return prev;
      return prev + digit;
    });
  }, []);

  const handleDecimal = useCallback(() => {
    setErrorMessage(null);
    setAmountInput((prev) => {
      if (prev.includes(".")) return prev;
      return prev + ".";
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setErrorMessage(null);
    setAmountInput((prev) => {
      if (prev.length <= 1) return "0";
      const next = prev.slice(0, -1);
      return next === "" ? "0" : next;
    });
  }, []);

  const handleClear = useCallback(() => {
    setErrorMessage(null);
    setShowDemoHintInError(false);
    setAmountInput("0");
  }, []);

  const handleQuickAdd = useCallback((value: number) => {
    setErrorMessage(null);
    setShowDemoHintInError(false);
    setAmountInput((prev) => {
      const current = Number.parseFloat(prev);
      const base = Number.isFinite(current) ? current : 0;
      const next = Math.min(100000, Math.round((base + value) * 100) / 100);
      return Number.isInteger(next) ? String(next) : next.toFixed(2);
    });
  }, []);

  // Soporte de teclado físico para uso rápido en tablet/laptop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeCharge || paidTransaction) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === ".") {
        e.preventDefault();
        handleDecimal();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeCharge,
    paidTransaction,
    handleDigit,
    handleDecimal,
    handleBackspace,
    handleClear,
  ]);

  const confirmPaymentReceived = useCallback(
    (tx: TransactionRecord, nextSummary?: DailySummary) => {
      setActiveCharge(null);
      setPaidTransaction(tx);
      if (nextSummary) {
        setSummary(nextSummary);
      }
      if (!announcedIdsRef.current.has(tx.id)) {
        announcedIdsRef.current.add(tx.id);
        speakPaymentReceived(tx.amount, { muted });
      }
    },
    [muted]
  );

  // Sondeo cada 1.5 segundos mientras el modal QR está abierto
  useEffect(() => {
    if (!activeCharge) return;

    let cancelled = false;
    const operationId = activeCharge.operationId;

    const checkStatus = async () => {
      try {
        const res = await fetch(
          `/api/pey/estado?id=${encodeURIComponent(operationId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json()) as PaymentStatusResponse;
        if (cancelled || !data.ok) return;

        if (data.summary) {
          setSummary(data.summary);
        }

        if (data.transaction?.status === "PAGADO") {
          confirmPaymentReceived(data.transaction, data.summary);
        }
      } catch {
        // Reintentar en el siguiente ciclo de 1.5s sin interrumpir la pantalla QR
      }
    };

    const intervalId = window.setInterval(checkStatus, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [activeCharge, confirmPaymentReceived]);

  const startCharge = async (overrideDemo?: boolean) => {
    if (numericAmount < 1) {
      setErrorMessage("Ingresa un monto de al menos $1.00 MXN para cobrar.");
      return;
    }

    primeSoundbox();
    setCreatingCharge(true);
    setErrorMessage(null);
    setShowDemoHintInError(false);

    const useDemo = overrideDemo ?? demoMode;

    try {
      const response = await fetch("/api/pey/crear-cobro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numericAmount,
          concept: concept.trim(),
          demoMode: useDemo,
        }),
      });

      const data = (await response.json()) as CreateChargeResponse;

      if (!response.ok || !data.ok) {
        const msg =
          data.error ?? "No se pudo crear el cobro CoDi. Intenta de nuevo.";
        setErrorMessage(msg);
        if (msg.includes("PEY_API_KEY")) {
          setShowDemoHintInError(true);
        }
        return;
      }

      setActiveCharge(data);
    } catch {
      setErrorMessage(
        "No hay conexión con el servidor. Verifica tu red e intenta nuevamente."
      );
    } finally {
      setCreatingCharge(false);
    }
  };

  const handleSimulateDemoPayment = async () => {
    if (!activeCharge) return;
    const res = await fetch("/api/pey/simular", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operationId: activeCharge.operationId }),
    });
    if (!res.ok) return;

    // Consultar inmediatamente estado actualizado para disparar el flujo idéntico al webhook
    const statusRes = await fetch(
      `/api/pey/estado?id=${encodeURIComponent(activeCharge.operationId)}`,
      { cache: "no-store" }
    );
    if (statusRes.ok) {
      const data = (await statusRes.json()) as PaymentStatusResponse;
      if (data.transaction?.status === "PAGADO") {
        confirmPaymentReceived(data.transaction, data.summary);
      }
    }
  };

  const handleDoneAfterPayment = () => {
    setPaidTransaction(null);
    setAmountInput("0");
    setConcept("");
  };

  const handleTestVoice = () => {
    primeSoundbox();
    const sample = numericAmount >= 1 ? numericAmount : 150;
    speakPaymentReceived(sample, { muted: false });
  };

  const displayAmount = useMemo(() => {
    if (!amountInput.includes(".")) {
      return formatMXN(numericAmount).replace(".00", "");
    }
    const [intPart, decPart = ""] = amountInput.split(".");
    const intFormatted = new Intl.NumberFormat("es-MX").format(
      Number(intPart || "0")
    );
    return `$${intFormatted}.${decPart}`;
  }, [amountInput, numericAmount]);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-4 py-4 sm:px-6 sm:py-6">
      {/* Barra superior */}
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-950">
              CajaYa
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Mostrador instantáneo · 0% comisión
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              muted
                ? "border-slate-200 bg-white text-slate-500"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
            title={
              muted
                ? "Activar alertas de voz"
                : "Silenciar alertas de voz"
            }
          >
            {muted ? (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                Silenciada
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                Bocina activa
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleTestVoice}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95"
          >
            Probar voz
          </button>
        </div>
      </header>

      {/* Panel principal del Mostrador */}
      <main className="flex-1 space-y-5">
        <section
          aria-label="Mostrador de cobro"
          className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6"
        >
          {/* Selector discreto de entorno */}
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Cobro en pesos (MXN)
            </span>

            <button
              type="button"
              onClick={() => {
                setDemoMode((prev) => !prev);
                setErrorMessage(null);
                setShowDemoHintInError(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                demoMode
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              {demoMode ? "Modo Prueba activo" : "Modo En Vivo"}
            </button>
          </div>

          {/* Pantalla de monto */}
          <div className="rounded-2xl border border-slate-200 bg-slate-950 px-5 py-5 text-right text-white">
            <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
              Monto a cobrar
            </p>
            <p
              className="mt-1 truncate font-mono text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl"
              aria-live="polite"
            >
              {displayAmount}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {numericAmount < 1
                ? "Monto mínimo para cobrar: $1.00 MXN"
                : `${formatMXN(numericAmount)} · Liquidación inmediata`}
            </p>
          </div>

          {/* Concepto o nota corta */}
          <div className="mt-4">
            <label
              htmlFor="concept-input"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Nota o concepto (opcional)
            </label>
            <input
              id="concept-input"
              type="text"
              maxLength={40}
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Ej. Orden de tacos"
              disabled={creatingCharge}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
            />
          </div>

          {/* Teclado numérico */}
          <div className="mt-4">
            <NumericKeypad
              onDigit={handleDigit}
              onDecimal={handleDecimal}
              onBackspace={handleBackspace}
              onClear={handleClear}
              onQuickAdd={handleQuickAdd}
              disabled={creatingCharge}
            />
          </div>

          {/* Alerta de error clara */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-left"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div className="flex-1 text-xs leading-relaxed font-medium text-rose-800">
                  <p>{errorMessage}</p>
                  {showDemoHintInError && (
                    <button
                      type="button"
                      onClick={() => {
                        setDemoMode(true);
                        void startCharge(true);
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Activar Modo Prueba y generar QR ahora
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Botón principal de cobro */}
          <button
            type="button"
            disabled={!canCharge}
            onClick={() => void startCharge()}
            className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-6 py-4.5 text-base font-extrabold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none sm:text-lg"
          >
            {creatingCharge ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Generando cobro CoDi...
              </>
            ) : (
              <>
                <QrCode className="h-5 w-5" />
                Cobrar con CoDi (0% comisión)
              </>
            )}
          </button>
        </section>

        {/* Corte de Caja en vivo debajo del teclado */}
        <CashRegisterSummary summary={summary} />
      </main>

      {/* Pie de cumplimiento Hackatón */}
      <footer className="mt-8 border-t border-slate-200/80 pt-4 text-center">
        <p className="text-xs font-medium text-slate-500">
          Desarrollado durante el Hackatón México 2026 · Integración
          independiente con CoDi vía API de Pey
        </p>
      </footer>

      {/* Modal QR pantalla completa */}
      {activeCharge && (
        <QrPaymentModal
          charge={activeCharge}
          onClose={() => setActiveCharge(null)}
          onSimulateSuccess={
            activeCharge.isDemo ? handleSimulateDemoPayment : undefined
          }
        />
      )}

      {/* Pantalla verde de pago recibido */}
      {paidTransaction && (
        <PaymentSuccessOverlay
          transaction={paidTransaction}
          onReplayVoice={() =>
            speakPaymentReceived(paidTransaction.amount, { muted: false })
          }
          onDone={handleDoneAfterPayment}
        />
      )}
    </div>
  );
}
