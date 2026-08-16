import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";

export const dynamic = "force-dynamic";

type Payload = {
  name?: string;
  sku?: string;
  unit?: string;
  stock?: number;
  minStock?: number;
  costPrice?: number;
  sellPrice?: number;
  adjust?: number;
};

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId)) {
      return Response.json({ error: "ID tidak valid." }, { status: 400 });
    }
    const body = (await request.json()) as Payload;

    if (typeof body.adjust === "number" && body.adjust !== 0) {
      const [updated] = await db
        .update(products)
        .set({ stock: sql`greatest(0, ${products.stock} + ${Math.round(body.adjust)})` })
        .where(eq(products.id, productId))
        .returning();
      return Response.json({ product: updated });
    }

    const patch: Partial<typeof products.$inferInsert> = {};
    if (body.name !== undefined) patch.name = body.name.trim();
    if (body.sku !== undefined) patch.sku = body.sku.toUpperCase();
    if (body.unit !== undefined) patch.unit = body.unit;
    if (body.stock !== undefined) patch.stock = Math.max(0, Math.round(Number(body.stock)));
    if (body.minStock !== undefined) patch.minStock = Math.max(0, Math.round(Number(body.minStock)));
    if (body.costPrice !== undefined) patch.costPrice = String(Math.round(Number(body.costPrice)));
    if (body.sellPrice !== undefined) patch.sellPrice = String(Math.round(Number(body.sellPrice)));

    if (Object.keys(patch).length === 0) {
      return Response.json({ error: "Tidak ada perubahan." }, { status: 400 });
    }

    const [updated] = await db
      .update(products)
      .set(patch)
      .where(eq(products.id, productId))
      .returning();
    if (!updated) return Response.json({ error: "Produk tidak ditemukan." }, { status: 404 });
    return Response.json({ product: updated });
  } catch (error) {
    console.error("[PATCH /api/products/:id]", error);
    return Response.json({ error: "Gagal memperbarui produk." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId)) {
      return Response.json({ error: "ID tidak valid." }, { status: 400 });
    }
    await db.delete(products).where(eq(products.id, productId));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("[DELETE /api/products/:id]", error);
    return Response.json({ error: "Gagal menghapus produk." }, { status: 500 });
  }
}
