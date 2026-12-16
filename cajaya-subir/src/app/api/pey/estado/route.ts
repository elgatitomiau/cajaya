import { NextResponse } from "next/server";
import {
  deletePendingTransaction,
  getAllTransactions,
  getDailySummary,
  getTransactionById,
} from "@/lib/store";
import type { PaymentStatusResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();

    const [summary, transactions] = await Promise.all([
      getDailySummary(),
      getAllTransactions(),
    ]);

    if (!id) {
      const payload: PaymentStatusResponse = {
        ok: true,
        summary,
        transactions,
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
          transactions,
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
      transactions,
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

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { ok: false, error: "Falta el identificador de la operación." },
        { status: 400 }
      );
    }

    await deletePendingTransaction(id);
    const [summary, transactions] = await Promise.all([
      getDailySummary(),
      getAllTransactions(),
    ]);

    return NextResponse.json(
      {
        ok: true,
        summary,
        transactions,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("[CajaYa estado DELETE] Error cancelando cobro:", err);
    return NextResponse.json(
      { ok: false, error: "No se pudo cancelar el cobro pendiente." },
      { status: 500 }
    );
  }
}
