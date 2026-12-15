import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getTransactionById, markTransactionPaid } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Endpoint exclusivo para simular la llegada del webhook de Pey
 * únicamente en transacciones creadas en Modo Prueba (isDemo = true).
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      operationId?: unknown;
    } | null;

    const operationId =
      typeof body?.operationId === "string" ? body.operationId.trim() : "";

    if (!operationId) {
      return NextResponse.json(
        { ok: false, error: "Falta el identificador de operación." },
        { status: 400 }
      );
    }

    const existing = await getTransactionById(operationId);
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "No se encontró la operación solicitada." },
        { status: 404 }
      );
    }

    if (!existing.isDemo) {
      return NextResponse.json(
        {
          ok: false,
          error: "Solo las operaciones en Modo Prueba pueden simularse.",
        },
        { status: 403 }
      );
    }

    const simulatedFolio = `CODI${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const updated = await markTransactionPaid({
      identifiers: [existing.id],
      folio: simulatedFolio,
      paidAt: new Date().toISOString(),
    });

    return NextResponse.json({
      ok: true,
      transaction: updated,
    });
  } catch (err) {
    console.error("[CajaYa simular] Error:", err);
    return NextResponse.json(
      { ok: false, error: "No se pudo simular el pago." },
      { status: 500 }
    );
  }
}
