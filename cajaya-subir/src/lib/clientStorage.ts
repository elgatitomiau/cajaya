import type { TransactionRecord } from "./types";

const LEDGER_STORAGE_KEY = "cajaya:ledger:v1";
const CANCELLED_IDS_KEY = "cajaya:cancelled:v1";
const VOICE_MUTED_KEY = "cajaya:voice_muted:v1";

const COOKIE_VOICE_MUTED = "cajaya_voice_muted";
const COOKIE_SESSION = "cajaya_session";

type Listener = () => void;
const listeners = new Set<Listener>();
let storageListenerAttached = false;

export function notifyClientStorageChanged(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeClientStorage(listener: Listener): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined" && !storageListenerAttached) {
    storageListenerAttached = true;
    window.addEventListener("storage", () => notifyClientStorageChanged());
  }
  return () => {
    listeners.delete(listener);
  };
}

function setEssentialCookie(name: string, value: string, maxAgeSeconds: number): void {
  if (typeof document === "undefined") return;
  try {
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
      value
    )}; Path=/; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
  } catch {
    // Ignorar si las cookies están restringidas
  }
}

function getEssentialCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  try {
    const target = `${encodeURIComponent(name)}=`;
    const parts = document.cookie.split(";").map((c) => c.trim());
    for (const part of parts) {
      if (part.startsWith(target)) {
        return decodeURIComponent(part.slice(target.length));
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function ensureEssentialSessionCookie(): void {
  if (typeof document === "undefined") return;
  const existing = getEssentialCookie(COOKIE_SESSION);
  if (!existing) {
    setEssentialCookie(COOKIE_SESSION, "active", 60 * 60 * 24 * 30);
  }
}

export function loadVoiceMutedPreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const ls = window.localStorage.getItem(VOICE_MUTED_KEY);
    if (ls === "1" || ls === "true") return true;
    if (ls === "0" || ls === "false") return false;
  } catch {
    // Continuar con cookie esencial
  }
  const cookieVal = getEssentialCookie(COOKIE_VOICE_MUTED);
  return cookieVal === "1";
}

export function saveVoiceMutedPreference(muted: boolean): void {
  if (typeof window === "undefined") return;
  const flag = muted ? "1" : "0";
  try {
    window.localStorage.setItem(VOICE_MUTED_KEY, flag);
  } catch {
    // Ignorar fallo de cuota
  }
  setEssentialCookie(COOKIE_VOICE_MUTED, flag, 60 * 60 * 24 * 365);
  notifyClientStorageChanged();
}

export function loadCancelledIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(CANCELLED_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === "string"));
    }
  } catch {
    // Ignorar error de lectura
  }
  return new Set();
}

export function addCancelledId(id: string): Set<string> {
  const current = loadCancelledIds();
  current.add(id);
  const trimmed = Array.from(current).slice(-200);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CANCELLED_IDS_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignorar error de escritura
    }
  }
  return new Set(trimmed);
}

export function loadPersistedLedger(): TransactionRecord[] {
  if (typeof window === "undefined") return [];
  ensureEssentialSessionCookie();
  try {
    const raw = window.localStorage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const cancelled = loadCancelledIds();
    return parsed.filter(
      (item): item is TransactionRecord =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as TransactionRecord).id === "string" &&
        !cancelled.has((item as TransactionRecord).id)
    );
  } catch {
    return [];
  }
}

export function savePersistedLedger(records: TransactionRecord[]): void {
  if (typeof window === "undefined") return;
  ensureEssentialSessionCookie();
  try {
    const sorted = [...records]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 1000);
    window.localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // Ignorar fallo de cuota en localStorage
  }
  notifyClientStorageChanged();
}

/**
 * Combina movimientos locales y remotos preservando confirmaciones PAGADO
 * y respetando cobros pendientes cancelados por el usuario.
 */
export function mergeLedgers(
  localRecords: TransactionRecord[],
  remoteRecords: TransactionRecord[],
  cancelledIds: Set<string>
): TransactionRecord[] {
  const byId = new Map<string, TransactionRecord>();

  const upsert = (tx: TransactionRecord) => {
    if (cancelledIds.has(tx.id)) return;
    const prev = byId.get(tx.id);
    if (!prev) {
      byId.set(tx.id, tx);
      return;
    }

    // Si alguno ya está PAGADO, priorizar el estado liquidado
    if (tx.status === "PAGADO" && prev.status !== "PAGADO") {
      byId.set(tx.id, {
        ...prev,
        ...tx,
        qrString: tx.qrString ?? prev.qrString,
        qrImage: tx.qrImage ?? prev.qrImage,
      });
    } else if (prev.status === "PAGADO" && tx.status !== "PAGADO") {
      byId.set(tx.id, prev);
    } else {
      byId.set(tx.id, {
        ...prev,
        ...tx,
        qrString: tx.qrString ?? prev.qrString,
        qrImage: tx.qrImage ?? prev.qrImage,
      });
    }
  };

  for (const item of localRecords) upsert(item);
  for (const item of remoteRecords) upsert(item);

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
