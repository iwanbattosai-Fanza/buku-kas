import { db } from "@/db";
import { transactions } from "@/db/schema";
import { isTxType } from "@/lib/domain";

export const dynamic = "force-dynamic";

type Payload = {
  type?: string;
  description?: string;
  category?: string;
  amount?: number | string;
  occurredAt?: string;
  accountId?: number | null;
  contact?: string | null;
  dueDate?: string | null;
  settled?: boolean;
  proofUrl?: string | null;
  note?: string | null;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Payload;

    if (!isTxType(body.type)) {
      return Response.json({ error: "Jenis transaksi tidak valid." }, { status: 400 });
    }
    const description = (body.description ?? "").trim();
    if (!description) {
      return Response.json({ error: "Deskripsi wajib diisi." }, { status: 400 });
    }
    const amount = Number(body.amount ?? 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      return Response.json({ error: "Nominal harus lebih dari 0." }, { status: 400 });
    }

    const [created] = await db
      .insert(transactions)
      .values({
        type: body.type,
        description,
        category: (body.category ?? "Lain-lain").trim() || "Lain-lain",
        amount: String(Math.round(amount)),
        occurredAt: body.occurredAt ? new Date(body.occurredAt) : new Date(),
        accountId: body.accountId ?? null,
        contact: body.contact ?? null,
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        settled: body.settled ?? true,
        proofUrl: body.proofUrl ?? null,
        note: body.note ?? null,
      })
      .returning();

    return Response.json({ transaction: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/transactions]", error);
    return Response.json({ error: "Gagal menyimpan transaksi." }, { status: 500 });
  }
}
