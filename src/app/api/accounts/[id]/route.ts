import { eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts, transactions } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const accountId = Number(id);
    if (!Number.isInteger(accountId)) {
      return Response.json({ error: "ID tidak valid." }, { status: 400 });
    }
    // Detach transactions instead of deleting the history.
    await db
      .update(transactions)
      .set({ accountId: null })
      .where(eq(transactions.accountId, accountId));
    await db.delete(accounts).where(eq(accounts.id, accountId));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("[DELETE /api/accounts/:id]", error);
    return Response.json({ error: "Gagal menghapus akun." }, { status: 500 });
  }
}

export async function GET() {
  const orphaned = await db
    .select({ value: sql<number>`count(*)` })
    .from(transactions)
    .where(isNull(transactions.accountId));
  return Response.json({ orphaned: Number(orphaned[0]?.value ?? 0) });
}
