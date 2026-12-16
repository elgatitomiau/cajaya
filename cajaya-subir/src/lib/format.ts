import type { TimeRangeFilter, TransactionRecord } from "./types";

export const TIME_RANGE_OPTIONS: { value: TimeRangeFilter; label: string }[] = [
  { value: "hoy", label: "Hoy" },
  { value: "ayer", label: "Ayer" },
  { value: "ultima_semana", label: "Última semana" },
  { value: "ultimo_mes", label: "Último mes" },
  { value: "ultimo_ano", label: "Último año" },
  { value: "ultimos_3_anos", label: "Últimos 3 años" },
  { value: "ultimos_5_anos", label: "Últimos 5 años" },
];

/**
 * Detecta la zona horaria real del navegador del usuario.
 */
export function getBrowserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Formatea una cantidad numérica en pesos mexicanos (MXN).
 */
export function formatMXN(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Formatea fecha y hora local exactamente como estado de cuenta: "dd MMM yyyy, HH:mm".
 */
export function formatStatementDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";

  const tz = getBrowserTimeZone();
  const parts = new Intl.DateTimeFormat("es-MX", {
    timeZone: tz,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  const day = get("day");
  const month = get("month").replace(/\.$/, "");
  const year = get("year");
  const hour = get("hour") === "24" ? "00" : get("hour");
  const minute = get("minute");

  return `${day} ${month} ${year}, ${hour}:${minute}`;
}

/**
 * Formatea solo la hora local (HH:mm) en es-MX.
 */
export function formatLocalTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: getBrowserTimeZone(),
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/**
 * Devuelve la fecha actual formateada en la zona horaria local del navegador.
 */
export function formatCurrentLocalDate(): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: getBrowserTimeZone(),
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

/**
 * Formatea el monto para la locución de voz en español mexicano.
 */
export function formatSpokenAmount(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  if (Number.isInteger(rounded)) {
    return String(rounded);
  }
  return rounded.toFixed(2);
}

/**
 * Filtra movimientos según el rango de tiempo seleccionado usando la hora local del usuario.
 */
export function filterTransactionsByRange(
  transactions: TransactionRecord[],
  range: TimeRangeFilter
): TransactionRecord[] {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );

  let minTime = startOfToday.getTime();
  let maxTime = Number.POSITIVE_INFINITY;

  switch (range) {
    case "hoy": {
      minTime = startOfToday.getTime();
      break;
    }
    case "ayer": {
      const startOfYesterday = new Date(startOfToday);
      startOfYesterday.setDate(startOfYesterday.getDate() - 1);
      minTime = startOfYesterday.getTime();
      maxTime = startOfToday.getTime() - 1;
      break;
    }
    case "ultima_semana": {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - 6);
      minTime = d.getTime();
      break;
    }
    case "ultimo_mes": {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - 29);
      minTime = d.getTime();
      break;
    }
    case "ultimo_ano": {
      const d = new Date(startOfToday);
      d.setFullYear(d.getFullYear() - 1);
      minTime = d.getTime();
      break;
    }
    case "ultimos_3_anos": {
      const d = new Date(startOfToday);
      d.setFullYear(d.getFullYear() - 3);
      minTime = d.getTime();
      break;
    }
    case "ultimos_5_anos": {
      const d = new Date(startOfToday);
      d.setFullYear(d.getFullYear() - 5);
      minTime = d.getTime();
      break;
    }
  }

  return transactions
    .filter((tx) => {
      const refIso = tx.status === "PAGADO" ? tx.paidAt ?? tx.createdAt : tx.createdAt;
      const ms = new Date(refIso).getTime();
      if (!Number.isFinite(ms)) return false;
      return ms >= minTime && ms <= maxTime;
    })
    .sort((a, b) => {
      const timeA = new Date(a.paidAt ?? a.createdAt).getTime();
      const timeB = new Date(b.paidAt ?? b.createdAt).getTime();
      return timeB - timeA;
    });
}
