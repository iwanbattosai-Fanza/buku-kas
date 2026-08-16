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
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Payload;
    const name = (body.name ?? "").trim();
    if (!name) return Response.json({ error: "Nama produk wajib diisi." }, { status: 400 });

    const [created] = await db
      .insert(products)
      .values({
        name,
        sku: (body.sku ?? name.slice(0, 6)).toUpperCase(),
        unit: body.unit ?? "pcs",
        stock: Math.max(0, Math.round(Number(body.stock ?? 0))),
        minStock: Math.max(0, Math.round(Number(body.minStock ?? 0))),
        costPrice: String(Math.max(0, Math.round(Number(body.costPrice ?? 0)))),
        sellPrice: String(Math.max(0, Math.round(Number(body.sellPrice ?? 0)))),
      })
      .returning();

    return Response.json({ product: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/products]", error);
    return Response.json({ error: "Gagal menyimpan produk." }, { status: 500 });
  }
}
