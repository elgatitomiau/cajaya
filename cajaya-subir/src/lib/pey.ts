import crypto from "node:crypto";

export interface ParsedQrPayload {
  qrString: string | null;
  qrImage: string | null;
}

/**
 * Normaliza la respuesta de QR (texto CoDi, URL o imagen base64) devuelta por Pey.
 */
export function extractQrPayload(raw: Record<string, unknown>): ParsedQrPayload {
  const nested =
    raw.data && typeof raw.data === "object"
      ? (raw.data as Record<string, unknown>)
      : null;

  const pickString = (keys: string[]): string | null => {
    for (const key of keys) {
      const top = raw[key];
      if (typeof top === "string" && top.trim()) return top.trim();
      if (nested) {
        const inner = nested[key];
        if (typeof inner === "string" && inner.trim()) return inner.trim();
      }
    }
    return null;
  };

  const imageCandidate = pickString([
    "qrImage",
    "qr_image",
    "qrUrl",
    "qr_url",
    "image",
    "base64",
  ]);
  const codeCandidate = pickString([
    "qrString",
    "qr_string",
    "qrCode",
    "qr_code",
    "qr",
    "qrText",
    "codiQr",
    "payload",
  ]);

  let qrImage: string | null = null;
  let qrString: string | null = null;

  if (imageCandidate) {
    if (
      imageCandidate.startsWith("data:image/") ||
      imageCandidate.startsWith("https://") ||
      imageCandidate.startsWith("http://")
    ) {
      qrImage = imageCandidate;
    } else {
      qrImage = `data:image/png;base64,${imageCandidate}`;
    }
  }

  if (codeCandidate) {
    const looksLikeDataUri = codeCandidate.startsWith("data:image/");
    const looksLikeHttpUrl =
      codeCandidate.startsWith("https://") ||
      codeCandidate.startsWith("http://");
    const looksLikeBase64Png =
      codeCandidate.startsWith("iVBORw0KGgo") ||
      codeCandidate.startsWith("/9j/");

    if (looksLikeDataUri || looksLikeHttpUrl) {
      qrImage = qrImage ?? codeCandidate;
    } else if (looksLikeBase64Png) {
      qrImage = qrImage ?? `data:image/png;base64,${codeCandidate}`;
    } else {
      qrString = codeCandidate;
    }
  }

  return { qrString, qrImage };
}

export function extractCodiQrId(raw: Record<string, unknown>): string | null {
  const nested =
    raw.data && typeof raw.data === "object"
      ? (raw.data as Record<string, unknown>)
      : null;

  const keys = [
    "codiQrId",
    "id",
    "codiPnId",
    "transactionId",
    "operationId",
    "paymentId",
  ];
  for (const key of keys) {
    const top = raw[key];
    if (typeof top === "string" && top.trim()) return top.trim();
    if (nested) {
      const inner = nested[key];
      if (typeof inner === "string" && inner.trim()) return inner.trim();
    }
  }
  return null;
}

/**
 * Construye una cadena compatible con formato CoDi/EMVCo para demostración local.
 */
export function buildDemoCodiQrString(params: {
  operationId: string;
  amount: number;
  concept: string;
  numRef: string;
}): string {
  const payload = {
    DEV_DEMO: true,
    sistema: "CoDi-Banxico",
    comercio: "CajaYa Mostrador",
    op: params.operationId,
    monto: params.amount.toFixed(2),
    moneda: "MXN",
    concepto: params.concept,
    ref: params.numRef,
  };
  return `00020101021226410014mx.banxico.codi|${JSON.stringify(payload)}`;
}

/**
 * Verifica firmas Standard Webhooks (`whsec_...`) si PEY_WEBHOOK_SECRET está definido.
 */
export function verifyStandardWebhookSignature(params: {
  rawBody: string;
  webhookId: string | null;
  webhookTimestamp: string | null;
  webhookSignature: string | null;
  secret: string;
}): boolean {
  const { rawBody, webhookId, webhookTimestamp, webhookSignature, secret } = params;
  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return false;
  }

  const tsNum = Number(webhookTimestamp);
  if (!Number.isFinite(tsNum)) return false;
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - tsNum);
  if (ageSeconds > 300) {
    return false;
  }

  const cleanSecret = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const keyBytes = Buffer.from(cleanSecret, "base64");
  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const expectedSig = crypto
    .createHmac("sha256", keyBytes)
    .update(signedContent)
    .digest("base64");

  const signatures = webhookSignature.split(" ").map((entry) => {
    const parts = entry.split(",");
    return parts.length === 2 ? parts[1] : entry;
  });

  return signatures.some((sig) => {
    try {
      const a = Buffer.from(sig);
      const b = Buffer.from(expectedSig);
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    } catch {
      return false;
    }
  });
}
