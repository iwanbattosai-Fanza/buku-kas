import { eq } from "drizzle-orm";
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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const txId = Number(id);
    if (!Number.isInteger(txId)) {
      return Response.json({ error: "ID tidak valid." }, { status: 400 });
    }

    const body = (await request.json()) as Payload;
    const patch: Partial<typeof transactions.$inferInsert> = {};

    if (body.type !== undefined) {
      if (!isTxType(body.type)) {
        return Response.json({ error: "Jenis transaksi tidak valid." }, { status: 400 });
      }
      patch.type = body.type;
    }
    if (body.description !== undefined) {
      const description = body.description.trim();
      if (!description) {
        return Response.json({ error: "Deskripsi wajib diisi." }, { status: 400 });
      }
      patch.description = description;
    }
    if (body.category !== undefined) patch.category = body.category;
    if (body.amount !== undefined) {
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return Response.json({ error: "Nominal harus lebih dari 0." }, { status: 400 });
      }
      patch.amount = String(Math.round(amount));
    }
    if (body.occurredAt !== undefined) patch.occurredAt = new Date(body.occurredAt);
    if (body.accountId !== undefined) patch.accountId = body.accountId;
    if (body.contact !== undefined) patch.contact = body.contact;
    if (body.dueDate !== undefined) patch.dueDate = body.dueDate ? new Date(body.dueDate) : null;
    if (body.settled !== undefined) patch.settled = body.settled;
    if (body.proofUrl !== undefined) patch.proofUrl = body.proofUrl;
    if (body.note !== undefined) patch.note = body.note;

    if (Object.keys(patch).length === 0) {
      return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });
    }

    const [updated] = await db
      .update(transactions)
      .set(patch)
      .where(eq(transactions.id, txId))
      .returning();

    if (!updated) return Response.json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
    return Response.json({ transaction: updated });
  } catch (error) {
    console.error("[PATCH /api/transactions/:id]", error);
    return Response.json({ error: "Gagal memperbarui transaksi." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const txId = Number(id);
    if (!Number.isInteger(txId)) {
      return Response.json({ error: "ID tidak valid." }, { status: 400 });
    }
    await db.delete(transactions).where(eq(transactions.id, txId));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("[DELETE /api/transactions/:id]", error);
    return Response.json({ error: "Gagal menghapus transaksi." }, { status: 500 });
  }
}
