import { NextResponse } from "next/server";
import { verifyStandardWebhookSignature } from "@/lib/pey";
import { markTransactionPaid, saveTransaction } from "@/lib/store";
import type { TransactionRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAID_EVENT_TYPES = new Set([
  "codi.qr.payment_received",
  "codi.pn.payment_received",
  "payment.received",
  "payment.completed",
  "codi.payment_received",
]);

const PAID_STATUS_VALUES = new Set([
  "PAID",
  "PAGADO",
  "COMPLETED",
  "SETTLED",
  "SUCCESS",
]);

function pickString(obj: unknown, key: string): string | null {
  if (!obj || typeof obj !== "object") return null;
  const val = (obj as Record<string, unknown>)[key];
  if (typeof val === "string" && val.trim()) return val.trim();
  if (typeof val === "number" && Number.isFinite(val)) return String(val);
  return null;
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const webhookSecret = process.env.PEY_WEBHOOK_SECRET?.trim();

    if (webhookSecret) {
      const valid = verifyStandardWebhookSignature({
        rawBody,
        webhookId: request.headers.get("webhook-id"),
        webhookTimestamp: request.headers.get("webhook-timestamp"),
        webhookSignature: request.headers.get("webhook-signature"),
        secret: webhookSecret,
      });

      if (!valid) {
        return NextResponse.json(
          { ok: false, error: "Firma de webhook inválida." },
          { status: 401 }
        );
      }
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { ok: false, error: "Cuerpo JSON inválido." },
        { status: 400 }
      );
    }

    const eventType = pickString(payload, "type")?.toLowerCase() ?? "";
    const statusRaw = pickString(payload, "status")?.toUpperCase() ?? "";

    const isPaidEvent =
      PAID_EVENT_TYPES.has(eventType) ||
      PAID_STATUS_VALUES.has(statusRaw) ||
      Boolean(
        payload.datePaid &&
          !eventType.includes("expired") &&
          !eventType.includes("failed")
      );

    if (!isPaidEvent) {
      return NextResponse.json({
        ok: true,
        ignored: true,
        message: "Evento recibido sin cambio a PAGADO.",
      });
    }

    const metadata =
      payload.metadata && typeof payload.metadata === "object"
        ? (payload.metadata as Record<string, unknown>)
        : null;
    const externalMetadata =
      metadata?.externalMetadata && typeof metadata.externalMetadata === "object"
        ? (metadata.externalMetadata as Record<string, unknown>)
        : null;

    const identifiers = [
      pickString(payload, "codiQrId"),
      pickString(payload, "numRef"),
      pickString(payload, "codiPnId"),
      pickString(payload, "id"),
      pickString(payload, "operationId"),
      pickString(payload, "paymentId"),
      pickString(externalMetadata, "operationId"),
      pickString(metadata, "operationId"),
    ].filter((v): v is string => Boolean(v));

    // Guardar transactionId como folio de rastreo principal según especificación de Pey
    const folio =
      pickString(payload, "transactionId") ??
      pickString(metadata, "trackingKey") ??
      pickString(payload, "trackingKey") ??
      pickString(payload, "claveRastreo") ??
      pickString(payload, "folio") ??
      pickString(payload, "numRef") ??
      `SPEI-${Date.now().toString().slice(-8)}`;

    let paidAtIso = new Date().toISOString();
    const rawDatePaid = payload.datePaid;
    if (typeof rawDatePaid === "number" && Number.isFinite(rawDatePaid)) {
      const ms = rawDatePaid < 1e12 ? rawDatePaid * 1000 : rawDatePaid;
      paidAtIso = new Date(ms).toISOString();
    } else if (typeof rawDatePaid === "string" && rawDatePaid.trim()) {
      const parsed = new Date(rawDatePaid);
      if (!Number.isNaN(parsed.getTime())) {
        paidAtIso = parsed.toISOString();
      }
    }

    let updated = await markTransactionPaid({
      identifiers,
      folio,
      paidAt: paidAtIso,
    });

    // Respaldo si el webhook llega a una instancia serverless nueva y trae monto válido
    if (!updated) {
      const amount = Number(payload.amount);
      if (Number.isFinite(amount) && amount >= 1) {
        const fallbackRecord: TransactionRecord = {
          id:
            pickString(payload, "codiQrId") ??
            identifiers[0] ??
            `pey_${Date.now()}`,
          peyId:
            pickString(payload, "codiQrId") ??
            pickString(payload, "codiPnId") ??
            pickString(payload, "transactionId"),
          numRef: pickString(payload, "numRef") ?? folio.slice(-7),
          amount: Math.round(amount * 100) / 100,
          concept: pickString(payload, "concept") ?? "Cobro CajaYa",
          status: "PAGADO",
          qrString: null,
          qrImage: null,
          folio,
          createdAt: paidAtIso,
          paidAt: paidAtIso,
          isDemo: false,
        };
        updated = await saveTransaction(fallbackRecord);
      }
    }

    if (!updated) {
      return NextResponse.json(
        {
          ok: false,
          error: "No se encontró la operación correspondiente para conciliar.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      operationId: updated.id,
      status: updated.status,
      folio: updated.folio,
      paidAt: updated.paidAt,
    });
  } catch (err) {
    console.error("[CajaYa webhook] Error procesando notificación:", err);
    return NextResponse.json(
      { ok: false, error: "Error interno al procesar el webhook." },
      { status: 500 }
    );
  }
}
