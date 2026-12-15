import { NextResponse } from "next/server";
import { getDailySummary, getTransactionById } from "@/lib/store";
import type { PaymentStatusResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();

    const summary = await getDailySummary();

    if (!id) {
      const payload: PaymentStatusResponse = {
        ok: true,
        summary,
      };
      return NextResponse.json(payload, {
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }

    const transaction = await getTransactionById(id);

    if (!transaction) {
      return NextResponse.json(
        {
          ok: false,
          error: "Operación no encontrada.",
          summary,
        },
        {
          status: 404,
          headers: { "Cache-Control": "no-store, max-age=0" },
        }
      );
    }

    const payload: PaymentStatusResponse = {
      ok: true,
      transaction,
      summary,
    };

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err) {
    console.error("[CajaYa estado] Error consultando estado:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "No se pudo consultar el estado del cobro.",
      },
      { status: 500 }
    );
  }
}
