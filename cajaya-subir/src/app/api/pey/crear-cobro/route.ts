import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  buildDemoCodiQrString,
  extractCodiQrId,
  extractQrPayload,
} from "@/lib/pey";
import { saveTransaction } from "@/lib/store";
import type { CreateChargeResponse, TransactionRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

const DEFAULT_PEY_QR_URL = "https://api.pey.mx/codi/qr";

function generateUniqueNumRef(): string {
  // Referencia numérica única de 7 dígitos basada en timestamp + entropía mínima
  const tsPart = String(Date.now()).slice(-5);
  const randPart = String(crypto.randomInt(10, 99));
  return `${tsPart}${randPart}`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      amount?: unknown;
      concept?: unknown;
      demoMode?: unknown;
    } | null;

    if (!body) {
      return NextResponse.json(
        { ok: false, error: "Solicitud inválida. Envía el monto a cobrar." },
        { status: 400 }
      );
    }

    const parsedAmount = Number(body.amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 1) {
      return NextResponse.json(
        {
          ok: false,
          error: "Ingresa un monto válido de al menos $1.00 MXN.",
        },
        { status: 400 }
      );
    }

    if (parsedAmount > 100000) {
      return NextResponse.json(
        {
          ok: false,
          error: "El monto máximo por cobro CoDi es de $100,000.00 MXN.",
        },
        { status: 400 }
      );
    }

    const amount = Math.round(parsedAmount * 100) / 100;
    const rawConcept =
      typeof body.concept === "string" ? body.concept.trim() : "";
    const concept = (rawConcept || "Cobro en mostrador").slice(0, 40);
    const isDemo = body.demoMode === true;

    const operationId = `cy_${crypto.randomBytes(6).toString("hex")}`;
    const numRef = generateUniqueNumRef();
    const createdAt = new Date().toISOString();

    if (isDemo) {
      const qrString = buildDemoCodiQrString({
        operationId,
        amount,
        concept,
        numRef,
      });

      const demoTx: TransactionRecord = {
        id: operationId,
        peyId: operationId,
        numRef,
        amount,
        concept,
        status: "PENDIENTE",
        qrString,
        qrImage: null,
        folio: null,
        createdAt,
        paidAt: null,
        isDemo: true,
      };

      await saveTransaction(demoTx);

      const resPayload: CreateChargeResponse = {
        ok: true,
        operationId,
        peyId: operationId,
        numRef,
        amount,
        concept,
        status: "PENDIENTE",
        qrString,
        qrImage: null,
        isDemo: true,
      };

      return NextResponse.json(resPayload, { status: 201 });
    }

    const peyApiKey = process.env.PEY_API_KEY?.trim();
    const peyApiUrl = process.env.PEY_API_URL?.trim() || DEFAULT_PEY_QR_URL;

    if (!peyApiKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Falta configurar PEY_API_KEY en las variables de entorno. Activa el Modo Prueba si deseas simular un cobro ahora.",
        },
        { status: 500 }
      );
    }

    const peyPayload = {
      amount,
      concept,
      expiration: 600,
      numRef,
    };

    let upstreamRes: Response;
    try {
      upstreamRes = await fetch(peyApiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${peyApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(peyPayload),
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
    } catch (fetchErr) {
      const isTimeout =
        fetchErr instanceof Error &&
        (fetchErr.name === "TimeoutError" || fetchErr.name === "AbortError");

      return NextResponse.json(
        {
          ok: false,
          error: isTimeout
            ? "La conexión con la red de cobros tardó demasiado. Verifica tu internet e intenta de nuevo."
            : "No fue posible conectarse con el servidor de pagos en este momento.",
        },
        { status: isTimeout ? 504 : 502 }
      );
    }

    const upstreamText = await upstreamRes.text();
    let upstreamJson: Record<string, unknown> = {};
    try {
      upstreamJson = upstreamText
        ? (JSON.parse(upstreamText) as Record<string, unknown>)
        : {};
    } catch {
      upstreamJson = {};
    }

    if (!upstreamRes.ok) {
      const detail =
        typeof upstreamJson.message === "string"
          ? upstreamJson.message
          : typeof upstreamJson.error === "string"
          ? upstreamJson.error
          : `Error ${upstreamRes.status}`;

      console.error("[CajaYa crear-cobro] Error de Pey:", upstreamRes.status, detail);

      return NextResponse.json(
        {
          ok: false,
          error: `No se pudo generar el cobro CoDi (${detail}). Revisa tu configuración de PEY_API_KEY.`,
        },
        { status: upstreamRes.status >= 400 && upstreamRes.status < 500 ? 400 : 502 }
      );
    }

    const codiQrId = extractCodiQrId(upstreamJson);
    const { qrString, qrImage } = extractQrPayload(upstreamJson);

    if (!qrString && !qrImage) {
      console.error(
        "[CajaYa crear-cobro] Respuesta de Pey sin campo QR reconocido:",
        Object.keys(upstreamJson)
      );
      return NextResponse.json(
        {
          ok: false,
          error:
            "Pey no devolvió un código QR escaneable en la respuesta. Intenta de nuevo.",
        },
        { status: 502 }
      );
    }

    const record: TransactionRecord = {
      id: codiQrId ?? operationId,
      peyId: codiQrId,
      numRef,
      amount,
      concept,
      status: "PENDIENTE",
      qrString,
      qrImage,
      folio: null,
      createdAt,
      paidAt: null,
      isDemo: false,
    };

    await saveTransaction(record);

    const responsePayload: CreateChargeResponse = {
      ok: true,
      operationId: record.id,
      peyId: codiQrId,
      numRef,
      amount,
      concept,
      status: "PENDIENTE",
      qrString,
      qrImage,
      isDemo: false,
    };

    return NextResponse.json(responsePayload, { status: 201 });
  } catch (err) {
    console.error("[CajaYa crear-cobro] Error inesperado:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "Ocurrió un error inesperado al iniciar el cobro. Intenta de nuevo.",
      },
      { status: 500 }
    );
  }
}
