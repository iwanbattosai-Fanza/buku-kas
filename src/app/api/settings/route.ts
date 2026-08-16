import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { storeSettings } from "@/db/schema";

export const dynamic = "force-dynamic";

type Payload = {
  storeName?: string;
  ownerName?: string;
  city?: string;
  phone?: string;
  monthlyTarget?: number;
};

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Payload;
    const storeName = (body.storeName ?? "").trim();
    const ownerName = (body.ownerName ?? "").trim();
    if (!storeName || !ownerName) {
      return Response.json({ error: "Nama toko dan pemilik wajib diisi." }, { status: 400 });
    }

    const existing = await db
      .select()
      .from(storeSettings)
      .orderBy(asc(storeSettings.id))
      .limit(1);

    const values = {
      storeName,
      ownerName,
      city: (body.city ?? "").trim(),
      phone: (body.phone ?? "").trim(),
      monthlyTarget: String(Math.max(0, Math.round(Number(body.monthlyTarget ?? 0)))),
      updatedAt: new Date(),
    };

    if (existing[0]) {
      const [updated] = await db
        .update(storeSettings)
        .set(values)
        .where(eq(storeSettings.id, existing[0].id))
        .returning();
      return Response.json({ settings: updated });
    }

    const [created] = await db.insert(storeSettings).values(values).returning();
    return Response.json({ settings: created }, { status: 201 });
  } catch (error) {
    console.error("[PUT /api/settings]", error);
    return Response.json({ error: "Gagal menyimpan pengaturan." }, { status: 500 });
  }
}
