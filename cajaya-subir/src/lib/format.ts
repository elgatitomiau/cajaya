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
 * Formatea fecha local en formato numérico dd/MM/yyyy para CSV y etiquetas.
 */
export function formatLocalDateShort(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: getBrowserTimeZone(),
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/**
 * Formatea solo la hora local (HH:mm) en es-MX.
 */
export function formatLocalTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const formatted = new Intl.DateTimeFormat("es-MX", {
    timeZone: getBrowserTimeZone(),
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return formatted.startsWith("24:") ? `00:${formatted.slice(3)}` : formatted;
}

/**
 * Convierte un ISO string a YYYY-MM-DD en la zona horaria local del navegador.
 */
export function toLocalDateKey(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: getBrowserTimeZone(),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Formatea una fecha YYYY-MM-DD elegida en <input type="date"> al español natural.
 */
export function formatSelectedDateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const localNoon = new Date(y, m - 1, d, 12, 0, 0);
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(localNoon);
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

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Filtra movimientos por rango de tiempo o fecha exacta, y por texto de búsqueda.
 */
export function filterTransactions(params: {
  transactions: TransactionRecord[];
  range: TimeRangeFilter;
  exactDate?: string;
  searchQuery?: string;
}): TransactionRecord[] {
  const { transactions, range, exactDate = "", searchQuery = "" } = params;
  const trimmedDate = exactDate.trim();
  const normalizedQuery = normalizeSearchText(searchQuery);

  let dateFiltered: TransactionRecord[];

  if (trimmedDate) {
    dateFiltered = transactions.filter((tx) => {
      const refIso =
        tx.status === "PAGADO" ? tx.paidAt ?? tx.createdAt : tx.createdAt;
      return toLocalDateKey(refIso) === trimmedDate;
    });
  } else {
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

    dateFiltered = transactions.filter((tx) => {
      const refIso =
        tx.status === "PAGADO" ? tx.paidAt ?? tx.createdAt : tx.createdAt;
      const ms = new Date(refIso).getTime();
      if (!Number.isFinite(ms)) return false;
      return ms >= minTime && ms <= maxTime;
    });
  }

  const searched = normalizedQuery
    ? dateFiltered.filter((tx) => {
        const conceptText = normalizeSearchText(
          tx.concept || "Cobro en mostrador"
        );
        const folioText = normalizeSearchText(tx.folio ?? "");
        const numRefText = normalizeSearchText(tx.numRef ?? "");
        const amountPlain = tx.amount.toFixed(2);
        const amountInt = String(tx.amount);
        const amountFormatted = normalizeSearchText(formatMXN(tx.amount));

        return (
          conceptText.includes(normalizedQuery) ||
          folioText.includes(normalizedQuery) ||
          numRefText.includes(normalizedQuery) ||
          amountPlain.includes(normalizedQuery) ||
          amountInt.includes(normalizedQuery) ||
          amountFormatted.includes(normalizedQuery)
        );
      })
    : dateFiltered;

  return [...searched].sort((a, b) => {
    const timeA = new Date(a.paidAt ?? a.createdAt).getTime();
    const timeB = new Date(b.paidAt ?? b.createdAt).getTime();
    return timeB - timeA;
  });
}

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return /[",\n\r]/.test(escaped) ? `"${escaped}"` : escaped;
}

/**
 * Construye el contenido CSV UTF-8 con BOM listo para abrir en Excel.
 */
export function buildBankStatementCsv(
  transactions: TransactionRecord[],
  businessName = "Mostrador Principal"
): string {
  const header = [
    "Fecha",
    "Hora",
    "Negocio",
    "Concepto",
    "Folio CoDi",
    "Estado",
    "Monto MXN",
  ].join(",");

  const cleanBusiness = businessName.trim() || "Mostrador Principal";

  const rows = transactions.map((tx) => {
    const isPaid = tx.status === "PAGADO";
    const refIso = isPaid ? tx.paidAt ?? tx.createdAt : tx.createdAt;
    const cols = [
      formatLocalDateShort(refIso),
      formatLocalTime(refIso),
      cleanBusiness,
      tx.concept || "Cobro en mostrador",
      isPaid ? tx.folio ?? tx.numRef : tx.numRef,
      isPaid ? "Liquidado" : "Pendiente",
      tx.amount.toFixed(2),
    ];
    return cols.map(escapeCsvCell).join(",");
  });

  return `\uFEFF${[header, ...rows].join("\r\n")}`;
}
