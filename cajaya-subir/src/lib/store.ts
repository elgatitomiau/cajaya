import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { DailySummary, TransactionRecord } from "./types";

const KV_STORE_KEY = "cajaya:transactions:v1";
const LOCAL_FILE_PATH = path.join(os.tmpdir(), "cajaya-transactions.json");

interface GlobalWithStore {
  __cajayaTransactions?: Map<string, TransactionRecord>;
  __cajayaLoadedFromDisk?: boolean;
}

const globalForStore = globalThis as unknown as GlobalWithStore;

function getMemoryMap(): Map<string, TransactionRecord> {
  if (!globalForStore.__cajayaTransactions) {
    globalForStore.__cajayaTransactions = new Map<string, TransactionRecord>();
  }
  return globalForStore.__cajayaTransactions;
}

function isKvConfigured(): boolean {
  return Boolean(
    process.env.KV_REST_API_URL?.trim() && process.env.KV_REST_API_TOKEN?.trim()
  );
}

async function kvFetch<T>(commandPath: string, body?: unknown): Promise<T | null> {
  const baseUrl = process.env.KV_REST_API_URL?.trim().replace(/\/$/, "");
  const token = process.env.KV_REST_API_TOKEN?.trim();
  if (!baseUrl || !token) return null;

  const response = await fetch(`${baseUrl}${commandPath}`, {
    method: body !== undefined ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(`Error KV HTTP ${response.status}`);
  }

  return (await response.json()) as T;
}

async function readAllFromDisk(): Promise<TransactionRecord[]> {
  const map = getMemoryMap();
  if (!globalForStore.__cajayaLoadedFromDisk) {
    try {
      const raw = await fs.readFile(LOCAL_FILE_PATH, "utf8");
      const parsed = JSON.parse(raw) as TransactionRecord[];
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && item.id) {
            map.set(item.id, item);
          }
        }
      }
    } catch {
      // Archivo aún no existe o no es legible; se inicializa vacío
    }
    globalForStore.__cajayaLoadedFromDisk = true;
  }

  return Array.from(map.values());
}

async function writeAllToDisk(records: TransactionRecord[]): Promise<void> {
  const trimmed = records
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 500);

  const map = getMemoryMap();
  map.clear();
  for (const item of trimmed) {
    map.set(item.id, item);
  }

  try {
    await fs.writeFile(LOCAL_FILE_PATH, JSON.stringify(trimmed, null, 2), "utf8");
  } catch {
    // En entornos serverless de solo lectura la memoria global sigue activa
  }
}

async function loadAllTransactions(): Promise<TransactionRecord[]> {
  if (isKvConfigured()) {
    try {
      const res = await kvFetch<{ result: string | null }>(
        `/get/${encodeURIComponent(KV_STORE_KEY)}`
      );
      if (res?.result) {
        const parsed = JSON.parse(res.result) as TransactionRecord[];
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
      return [];
    } catch (err) {
      console.error("[CajaYa Store] Error leyendo Vercel KV, usando respaldo local:", err);
    }
  }

  return readAllFromDisk();
}

async function saveAllTransactions(records: TransactionRecord[]): Promise<void> {
  const trimmed = records
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 500);

  if (isKvConfigured()) {
    try {
      await kvFetch(`/set/${encodeURIComponent(KV_STORE_KEY)}`, trimmed);
      return;
    } catch (err) {
      console.error("[CajaYa Store] Error escribiendo en Vercel KV, usando respaldo local:", err);
    }
  }

  await writeAllToDisk(trimmed);
}

export async function saveTransaction(record: TransactionRecord): Promise<TransactionRecord> {
  const all = await loadAllTransactions();
  const idx = all.findIndex((item) => item.id === record.id);
  if (idx >= 0) {
    all[idx] = record;
  } else {
    all.unshift(record);
  }
  await saveAllTransactions(all);
  return record;
}

export async function getTransactionById(id: string): Promise<TransactionRecord | null> {
  const normalized = id.trim();
  if (!normalized) return null;
  const all = await loadAllTransactions();
  return (
    all.find(
      (item) =>
        item.id === normalized ||
        item.peyId === normalized ||
        item.numRef === normalized
    ) ?? null
  );
}

export async function markTransactionPaid(params: {
  identifiers: string[];
  folio: string;
  paidAt?: string;
}): Promise<TransactionRecord | null> {
  const candidates = params.identifiers
    .map((v) => v.trim())
    .filter(Boolean);

  if (candidates.length === 0) return null;

  const all = await loadAllTransactions();
  const idx = all.findIndex(
    (item) =>
      candidates.includes(item.id) ||
      (item.peyId !== null && candidates.includes(item.peyId)) ||
      candidates.includes(item.numRef)
  );

  if (idx < 0) return null;

  const existing = all[idx];
  const updated: TransactionRecord = {
    ...existing,
    status: "PAGADO",
    folio: params.folio || existing.folio || existing.numRef,
    paidAt: existing.paidAt ?? params.paidAt ?? new Date().toISOString(),
  };

  all[idx] = updated;
  await saveAllTransactions(all);
  return updated;
}

function getMexicoDateKey(isoDate: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(isoDate));
}

export async function getAllTransactions(): Promise<TransactionRecord[]> {
  const all = await loadAllTransactions();
  return all.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function deletePendingTransaction(id: string): Promise<boolean> {
  const normalized = id.trim();
  if (!normalized) return false;
  const all = await loadAllTransactions();
  const next = all.filter(
    (item) =>
      !(
        item.status === "PENDIENTE" &&
        (item.id === normalized ||
          item.peyId === normalized ||
          item.numRef === normalized)
      )
  );
  if (next.length === all.length) return false;
  await saveAllTransactions(next);
  return true;
}

export async function getDailySummary(): Promise<DailySummary> {
  const all = await loadAllTransactions();
  const todayKey = getMexicoDateKey(new Date().toISOString());

  const todaysRecords = all.filter((tx) => getMexicoDateKey(tx.createdAt) === todayKey);
  const paidToday = todaysRecords.filter((tx) => tx.status === "PAGADO");
  const pendingToday = todaysRecords.filter((tx) => tx.status === "PENDIENTE");

  const totalCollected = paidToday.reduce((sum, tx) => sum + tx.amount, 0);

  const dateLabel = new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return {
    totalCollected: Math.round(totalCollected * 100) / 100,
    commissionsPaid: 0,
    paidCount: paidToday.length,
    pendingCount: pendingToday.length,
    transactions: paidToday.sort((a, b) => {
      const timeA = new Date(a.paidAt ?? a.createdAt).getTime();
      const timeB = new Date(b.paidAt ?? b.createdAt).getTime();
      return timeB - timeA;
    }),
    dateLabel,
  };
}
