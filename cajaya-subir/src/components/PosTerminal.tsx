"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertCircle,
  Building2,
  HelpCircle,
  Loader2,
  PanelTop,
  QrCode,
  RotateCw,
  Settings2,
  ShieldCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  DEFAULT_MERCHANT_PROFILE,
  addCancelledId,
  formatMerchantDestination,
  getMerchantProfileRaw,
  loadCancelledIds,
  loadPersistedLedger,
  loadVoiceMutedPreference,
  mergeLedgers,
  parseMerchantProfile,
  saveMerchantProfile,
  savePersistedLedger,
  saveVoiceMutedPreference,
  subscribeClientStorage,
} from "@/lib/clientStorage";
import { formatMXN } from "@/lib/format";
import { primeSoundbox, speakPaymentReceived } from "@/lib/soundbox";
import type {
  CreateChargeResponse,
  MerchantProfile,
  PaymentStatusResponse,
  TransactionRecord,
} from "@/lib/types";
import { BankStatementLedger } from "./BankStatementLedger";
import { CajaYaLogo } from "./CajaYaLogo";
import { CounterStandModal } from "./CounterStandModal";
import { MerchantProfileModal } from "./MerchantProfileModal";
import { NumericKeypad } from "./NumericKeypad";
import { PaymentReceiptModal } from "./PaymentReceiptModal";
import { PaymentSuccessOverlay } from "./PaymentSuccessOverlay";
import { QrPaymentModal } from "./QrPaymentModal";
import {
  MerchantOverviewSection,
  QuickFlowStrip,
} from "./ValueOverviewSection";

interface PosTerminalProps {
  initialTransactions: TransactionRecord[];
}

const POLL_INTERVAL_MS = 2000;
const subscribeHydration = () => () => {};

export function PosTerminal({ initialTransactions }: PosTerminalProps) {
  const [amountInput, setAmountInput] = useState<string>("0");
  const [concept, setConcept] = useState<string>("");

  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );

  const muted = useSyncExternalStore(
    subscribeClientStorage,
    () => loadVoiceMutedPreference(),
    () => false
  );

  const merchantRaw = useSyncExternalStore(
    subscribeClientStorage,
    () => getMerchantProfileRaw(),
    () => ""
  );

  const merchant: MerchantProfile = useMemo(() => {
    if (!hydrated) return DEFAULT_MERCHANT_PROFILE;
    return parseMerchantProfile(merchantRaw);
  }, [hydrated, merchantRaw]);

  const merchantDestination = useMemo(
    () => formatMerchantDestination(merchant),
    [merchant]
  );

  const [creatingCharge, setCreatingCharge] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeCharge, setActiveCharge] = useState<CreateChargeResponse | null>(
    null
  );
  const [paidTransaction, setPaidTransaction] =
    useState<TransactionRecord | null>(null);
  const [remoteTransactions, setRemoteTransactions] =
    useState<TransactionRecord[]>(initialTransactions);

  const [showMerchantModal, setShowMerchantModal] = useState<boolean>(false);
  const [showCounterStand, setShowCounterStand] = useState<boolean>(false);
  const [standCharge, setStandCharge] = useState<CreateChargeResponse | null>(
    null
  );
  const [creatingStandCharge, setCreatingStandCharge] =
    useState<boolean>(false);
  const [standError, setStandError] = useState<string | null>(null);
  const [receiptTransaction, setReceiptTransaction] =
    useState<TransactionRecord | null>(null);

  const localLedgerRaw = useSyncExternalStore(
    subscribeClientStorage,
    () => {
      if (typeof window === "undefined") return "[]";
      return window.localStorage.getItem("cajaya:ledger:v1") ?? "[]";
    },
    () => "[]"
  );

  const transactions = useMemo(() => {
    if (!hydrated) return initialTransactions;
    let localRecords: TransactionRecord[] = [];
    try {
      const parsed = JSON.parse(localLedgerRaw) as unknown;
      if (Array.isArray(parsed)) {
        localRecords = parsed as TransactionRecord[];
      }
    } catch {
      localRecords = loadPersistedLedger();
    }
    return mergeLedgers(localRecords, remoteTransactions, loadCancelledIds());
  }, [hydrated, initialTransactions, localLedgerRaw, remoteTransactions]);

  const lastConfirmedPayment = useMemo(() => {
    const paid = transactions
      .filter((tx) => tx.status === "PAGADO")
      .sort((a, b) => {
        const timeA = new Date(a.paidAt ?? a.createdAt).getTime();
        const timeB = new Date(b.paidAt ?? b.createdAt).getTime();
        return timeB - timeA;
      });
    return paid[0] ?? null;
  }, [transactions]);

  const announcedIdsRef = useRef<Set<string>>(new Set());

  // Sincronizar movimientos locales y consultar actualizaciones pendientes en el servidor
  useEffect(() => {
    const merged = mergeLedgers(
      loadPersistedLedger(),
      initialTransactions,
      loadCancelledIds()
    );
    savePersistedLedger(merged);

    fetch("/api/pey/estado", { cache: "no-store" })
      .then((res) =>
        res.ok ? (res.json() as Promise<PaymentStatusResponse>) : null
      )
      .then((data) => {
        if (!data?.ok || !data.transactions) return;
        setRemoteTransactions(data.transactions);
        const refreshed = mergeLedgers(
          loadPersistedLedger(),
          data.transactions,
          loadCancelledIds()
        );
        savePersistedLedger(refreshed);
      })
      .catch(() => {});
  }, [initialTransactions]);

  const numericAmount = useMemo(() => {
    const parsed = Number.parseFloat(amountInput);
    return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : 0;
  }, [amountInput]);

  const canCharge = numericAmount >= 1 && !creatingCharge;

  const handleToggleMute = () => {
    saveVoiceMutedPreference(!muted);
  };

  const handleDigit = useCallback((digit: string) => {
    setErrorMessage(null);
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
    setAmountInput("0");
  }, []);

  const handleQuickAdd = useCallback((value: number) => {
    setErrorMessage(null);
    setAmountInput((prev) => {
      const current = Number.parseFloat(prev);
      const base = Number.isFinite(current) ? current : 0;
      const next = Math.min(100000, Math.round((base + value) * 100) / 100);
      return Number.isInteger(next) ? String(next) : next.toFixed(2);
    });
  }, []);

  // Soporte de teclado físico
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        activeCharge ||
        paidTransaction ||
        showMerchantModal ||
        showCounterStand ||
        receiptTransaction
      ) {
        return;
      }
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
    showMerchantModal,
    showCounterStand,
    receiptTransaction,
    handleDigit,
    handleDecimal,
    handleBackspace,
    handleClear,
  ]);

  const confirmPaymentReceived = useCallback(
    (tx: TransactionRecord, latestRemote?: TransactionRecord[]) => {
      setActiveCharge(null);
      setStandCharge(null);
      setPaidTransaction(tx);

      if (latestRemote) {
        setRemoteTransactions(latestRemote);
      }

      const merged = mergeLedgers(
        loadPersistedLedger(),
        latestRemote ? [...latestRemote, tx] : [tx],
        loadCancelledIds()
      );
      savePersistedLedger(merged);

      if (!announcedIdsRef.current.has(tx.id)) {
        announcedIdsRef.current.add(tx.id);
        speakPaymentReceived(tx.amount, {
          muted,
          concept: tx.concept,
        });
      }
    },
    [muted]
  );

  // Polling cada 2 segundos a /api/pey/estado mientras algún QR esté abierto (modal o cartel)
  const watchedChargeId =
    activeCharge?.operationId ?? standCharge?.operationId ?? null;

  useEffect(() => {
    if (!watchedChargeId) return;

    let cancelled = false;

    const checkStatus = async () => {
      try {
        const res = await fetch(
          `/api/pey/estado?id=${encodeURIComponent(watchedChargeId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json()) as PaymentStatusResponse;
        if (cancelled || !data.ok) return;

        if (data.transactions) {
          setRemoteTransactions(data.transactions);
          const merged = mergeLedgers(
            loadPersistedLedger(),
            data.transactions,
            loadCancelledIds()
          );
          savePersistedLedger(merged);
        }

        if (data.transaction?.status === "PAGADO") {
          confirmPaymentReceived(data.transaction, data.transactions);
        }
      } catch {
        // Reintentar en el siguiente intervalo de 2 segundos
      }
    };

    const intervalId = window.setInterval(checkStatus, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [watchedChargeId, confirmPaymentReceived]);

  const requestCreateCharge = async (
    amount: number,
    note: string
  ): Promise<{ data?: CreateChargeResponse; error?: string }> => {
    try {
      const response = await fetch("/api/pey/crear-cobro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          concept: note,
        }),
      });

      const data = (await response.json()) as CreateChargeResponse;

      if (!response.ok || !data.ok) {
        return {
          error:
            data.error ?? "No se pudo generar el cobro CoDi. Intenta de nuevo.",
        };
      }

      const newPendingRecord: TransactionRecord = {
        id: data.operationId,
        peyId: data.peyId,
        numRef: data.numRef,
        amount: data.amount,
        concept: data.concept || "Cobro en mostrador",
        status: "PENDIENTE",
        qrString: data.qrString,
        qrImage: data.qrImage,
        folio: null,
        createdAt: new Date().toISOString(),
        paidAt: null,
        isDemo: false,
      };

      const merged = mergeLedgers(
        loadPersistedLedger(),
        [newPendingRecord],
        loadCancelledIds()
      );
      savePersistedLedger(merged);
      return { data };
    } catch {
      return {
        error:
          "No hay conexión con el servidor. Verifica tu red e intenta nuevamente.",
      };
    }
  };

  const startCharge = async () => {
    if (numericAmount < 1) {
      setErrorMessage("Ingresa un monto de al menos $1.00 MXN para cobrar.");
      return;
    }

    primeSoundbox();
    setCreatingCharge(true);
    setErrorMessage(null);

    const { data, error } = await requestCreateCharge(
      numericAmount,
      concept.trim()
    );
    setCreatingCharge(false);

    if (error || !data) {
      setErrorMessage(error ?? "No se pudo generar el cobro CoDi.");
      return;
    }

    setActiveCharge(data);
  };

  const handleGenerateStandQr = async (
    amount: number,
    note: string
  ): Promise<CreateChargeResponse | null> => {
    primeSoundbox();
    setCreatingStandCharge(true);
    setStandError(null);

    const { data, error } = await requestCreateCharge(amount, note);
    setCreatingStandCharge(false);

    if (error || !data) {
      setStandError(error ?? "No se pudo generar el QR del mostrador.");
      return null;
    }

    setStandCharge(data);
    return data;
  };

  const handleViewPendingQr = (tx: TransactionRecord) => {
    primeSoundbox();
    setErrorMessage(null);
    setActiveCharge({
      ok: true,
      operationId: tx.id,
      peyId: tx.peyId,
      numRef: tx.numRef,
      amount: tx.amount,
      concept: tx.concept || "Cobro en mostrador",
      status: tx.status,
      qrString: tx.qrString,
      qrImage: tx.qrImage,
      isDemo: tx.isDemo,
    });
  };

  const handleCancelPending = async (target: { id: string }) => {
    addCancelledId(target.id);
    if (activeCharge?.operationId === target.id) {
      setActiveCharge(null);
    }
    if (standCharge?.operationId === target.id) {
      setStandCharge(null);
    }

    const updatedLocal = loadPersistedLedger().filter(
      (item) => item.id !== target.id
    );
    savePersistedLedger(updatedLocal);
    setRemoteTransactions((prev) =>
      prev.filter((item) => item.id !== target.id)
    );

    try {
      await fetch(`/api/pey/estado?id=${encodeURIComponent(target.id)}`, {
        method: "DELETE",
      });
    } catch {
      // El cobro ya quedó eliminado del almacenamiento esencial local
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
    speakPaymentReceived(sample, {
      muted: false,
      concept: concept.trim() || undefined,
    });
  };

  const handleReplayLastAlert = () => {
    if (!lastConfirmedPayment) return;
    primeSoundbox();
    speakPaymentReceived(lastConfirmedPayment.amount, {
      muted: false,
      concept: lastConfirmedPayment.concept,
    });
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
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-4 py-5 sm:px-6 sm:py-7">
      {/* Encabezado limpio de banca / POS */}
      <header
        className={`${
          showCounterStand || receiptTransaction ? "no-print " : ""
        }flex flex-col gap-3 pb-5`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CajaYaLogo />

          <div className="no-print flex flex-wrap items-center gap-2">
            <a
              href="#como-funciona"
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById("como-funciona")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2540] transition hover:bg-slate-50 active:scale-95"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#00A86B]" />
              ¿Cómo funciona?
            </a>

            <button
              type="button"
              onClick={handleToggleMute}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                muted
                  ? "border-[#E2E8F0] bg-white text-slate-500 hover:text-[#0A2540]"
                  : "border-emerald-200 bg-emerald-50 text-[#0A2540]"
              }`}
              aria-label={
                muted ? "Activar alertas de voz" : "Silenciar alertas de voz"
              }
            >
              {muted ? (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                  Bocina silenciada
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#00A86B]" />
                  Bocina activa
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleTestVoice}
              className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2540] transition hover:bg-slate-50 active:scale-95"
            >
              Probar audio
            </button>

            <button
              type="button"
              onClick={handleReplayLastAlert}
              disabled={!lastConfirmedPayment}
              title={
                lastConfirmedPayment
                  ? `Repetir aviso de ${formatMXN(lastConfirmedPayment.amount)}`
                  : "Aún no hay pagos confirmados"
              }
              className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2540] transition hover:bg-slate-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCw className="h-3 w-3" />
              Repetir último aviso
            </button>
          </div>
        </div>

        {/* Franja sutil del negocio y cuenta destino sin login */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-[#00A86B]" />
            <span className="truncate font-bold text-[#0A2540]">
              {merchant.businessName}
            </span>
            {merchantDestination && (
              <span className="truncate font-medium text-slate-500">
                · {merchantDestination}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMerchantModal(true)}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-bold text-[#0A2540] transition hover:border-slate-300 hover:bg-slate-200/60"
          >
            <Settings2 className="h-3 w-3" />
            Configurar negocio
          </button>
        </div>
      </header>

      {/* Cuerpo principal */}
      <main className="flex-1 space-y-5">
        {/* Tira visual de 3 pasos para comprensión inmediata */}
        <QuickFlowStrip />

        {/* Tarjeta del mostrador */}
        <section
          aria-label="Mostrador de cobro"
          className="no-print rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6"
        >
          {/* Pantalla de importe en azul marino bancario */}
          <div className="rounded-xl bg-[#0A2540] px-5 py-5 text-right text-white">
            <div className="flex items-center justify-between text-left">
              <span className="text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                Importe en MXN
              </span>
              <span className="text-[11px] font-semibold text-[#00A86B]">
                0% comisión
              </span>
            </div>
            <p
              className="mt-1.5 truncate text-4xl font-extrabold tracking-tight text-white tabular-nums sm:text-5xl"
              aria-live="polite"
            >
              {displayAmount}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-300 tabular-nums">
              {numericAmount < 1
                ? "Monto mínimo: $1.00 MXN"
                : `${formatMXN(numericAmount)} · Liquidación directa`}
            </p>
          </div>

          {/* Nota o concepto opcional */}
          <div className="mt-4">
            <label
              htmlFor="concept-input"
              className="mb-1.5 block text-xs font-bold text-[#0A2540]"
            >
              Concepto o nota (opcional)
            </label>
            <input
              id="concept-input"
              type="text"
              maxLength={40}
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Ej. Orden de tacos"
              disabled={creatingCharge}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-4 py-3 text-sm font-medium text-[#0A2540] placeholder:text-slate-400 focus:border-[#0A2540] focus:bg-white focus:outline-none disabled:opacity-60"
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

          {/* Alerta de error */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-left"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p className="text-xs leading-relaxed font-medium text-rose-800">
                {errorMessage}
              </p>
            </div>
          )}

          {/* Botón principal en verde esmeralda #00A86B */}
          <button
            type="button"
            disabled={!canCharge}
            onClick={() => void startCharge()}
            className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#00A86B] px-6 py-4 text-base font-extrabold text-white transition hover:bg-[#00945E] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 sm:text-lg"
          >
            {creatingCharge ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Generando código CoDi...
              </>
            ) : (
              <>
                <QrCode className="h-5 w-5" />
                Cobrar con CoDi (0% comisión)
              </>
            )}
          </button>

          {/* Franja de interoperabilidad bancaria en México */}
          <div className="mt-3.5 flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-2 text-center">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#00A86B]" />
            <p className="text-[11px] font-semibold text-slate-600">
              Compatible con cualquier app bancaria o billetera con CoDi en
              México (BBVA, Banorte, Santander, Citibanamex, Nu, Mercado Pago,
              HSBC y más).
            </p>
          </div>

          {/* Modo cartel para tableta o mostrador fijo */}
          <button
            type="button"
            onClick={() => {
              primeSoundbox();
              setStandError(null);
              setStandCharge(activeCharge);
              setShowCounterStand(true);
            }}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-bold text-[#0A2540] transition hover:bg-[#F5F7FA] active:scale-[0.99]"
          >
            <PanelTop className="h-4 w-4 text-[#0A2540]" />
            Cartel QR de Mostrador
          </button>
        </section>

        {/* Estado de Cuenta y Movimientos */}
        <BankStatementLedger
          transactions={transactions}
          merchant={merchant}
          hydrated={hydrated}
          isHiddenForPrint={showCounterStand || Boolean(receiptTransaction)}
          onViewQr={handleViewPendingQr}
          onCancelPending={(tx) => void handleCancelPending(tx)}
          onOpenReceipt={(tx) => setReceiptTransaction(tx)}
        />

        {/* Sección explicativa para comercios en México */}
        <MerchantOverviewSection />
      </main>

      {/* Pie discreto de una sola línea */}
      <footer
        className={`${
          showCounterStand || receiptTransaction ? "no-print " : ""
        }mt-8 border-t border-[#E2E8F0] pt-4 text-center`}
      >
        <p className="text-xs font-medium text-slate-500">
          CajaYa · Terminal CoDi con liquidación directa
        </p>
      </footer>

      {/* Modal de configuración del negocio */}
      {showMerchantModal && (
        <MerchantProfileModal
          initialProfile={merchant}
          onSave={(updated) => {
            saveMerchantProfile(updated);
            setShowMerchantModal(false);
          }}
          onClose={() => setShowMerchantModal(false)}
        />
      )}

      {/* Modal Cartel QR de Mostrador */}
      {showCounterStand && (
        <CounterStandModal
          merchant={merchant}
          standCharge={standCharge}
          creating={creatingStandCharge}
          errorMessage={standError}
          initialAmount={numericAmount >= 1 ? String(numericAmount) : "50"}
          initialConcept={concept}
          onGenerateStandQr={handleGenerateStandQr}
          onResetStandQr={() => {
            setStandCharge(null);
            setStandError(null);
          }}
          onClose={() => setShowCounterStand(false)}
        />
      )}

      {/* Modal QR */}
      {activeCharge && !showCounterStand && (
        <QrPaymentModal
          charge={activeCharge}
          onDismiss={() => setActiveCharge(null)}
          onCancelCharge={() =>
            void handleCancelPending({ id: activeCharge.operationId })
          }
        />
      )}

      {/* Pantalla verde de confirmación */}
      {paidTransaction && (
        <PaymentSuccessOverlay
          transaction={paidTransaction}
          hiddenForPrint={Boolean(receiptTransaction)}
          onReplayVoice={() =>
            speakPaymentReceived(paidTransaction.amount, {
              muted: false,
              concept: paidTransaction.concept,
            })
          }
          onOpenReceipt={() => setReceiptTransaction(paidTransaction)}
          onDone={handleDoneAfterPayment}
        />
      )}

      {/* Comprobante imprimible / PDF */}
      {receiptTransaction && (
        <PaymentReceiptModal
          transaction={receiptTransaction}
          merchant={merchant}
          onClose={() => setReceiptTransaction(null)}
        />
      )}
    </div>
  );
}
