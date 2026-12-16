export type TransactionStatus = "PENDIENTE" | "PAGADO" | "EXPIRADO" | "ERROR";

export interface TransactionRecord {
  /** Identificador interno de operación en CajaYa */
  id: string;
  /** Identificador devuelto por la API de Pey (codiPnId / codiQrId / id) */
  peyId: string | null;
  /** Referencia numérica enviada a CoDi / Banxico */
  numRef: string;
  /** Monto en pesos mexicanos (MXN) */
  amount: number;
  /** Concepto o nota corta de la venta */
  concept: string;
  /** Estado actual del cobro */
  status: TransactionStatus;
  /** Cadena QR CoDi (para renderizar con qrcode.react) */
  qrString: string | null;
  /** Imagen QR en base64 si el proveedor la devuelve como imagen */
  qrImage: string | null;
  /** Folio o clave de rastreo SPEI/CoDi al liquidarse */
  folio: string | null;
  /** Fecha/hora ISO de creación */
  createdAt: string;
  /** Fecha/hora ISO de confirmación de pago */
  paidAt: string | null;
  /** Indica si la operación se generó en modo de demostración local */
  isDemo: boolean;
}

export interface DailySummary {
  totalCollected: number;
  commissionsPaid: number;
  paidCount: number;
  pendingCount: number;
  transactions: TransactionRecord[];
  dateLabel: string;
}

export interface CreateChargeResponse {
  ok: boolean;
  operationId: string;
  peyId: string | null;
  numRef: string;
  amount: number;
  concept: string;
  status: TransactionStatus;
  qrString: string | null;
  qrImage: string | null;
  isDemo: boolean;
  error?: string;
}

export interface PaymentStatusResponse {
  ok: boolean;
  transaction?: TransactionRecord;
  summary?: DailySummary;
  transactions?: TransactionRecord[];
  error?: string;
}

export type TimeRangeFilter =
  | "hoy"
  | "ayer"
  | "ultima_semana"
  | "ultimo_mes"
  | "ultimo_ano"
  | "ultimos_3_anos"
  | "ultimos_5_anos";

export interface MerchantProfile {
  businessName: string;
  bankName: string;
  clabeLast4: string;
}
