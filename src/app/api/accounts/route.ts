import { db } from "@/db";
import { accounts } from "@/db/schema";

export const dynamic = "force-dynamic";

type Payload = { name?: string; kind?: string; openingBalance?: number };

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Payload;
    const name = (body.name ?? "").trim();
    if (!name) return Response.json({ error: "Nama akun wajib diisi." }, { status: 400 });

    const kind = ["cash", "bank", "ewallet"].includes(body.kind ?? "")
      ? (body.kind as string)
      : "cash";

    const [created] = await db
      .insert(accounts)
      .values({
        name,
        kind,
        openingBalance: String(Math.round(Number(body.openingBalance ?? 0))),
      })
      .returning();

    return Response.json({ account: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/accounts]", error);
    return Response.json({ error: "Gagal menyimpan akun." }, { status: 500 });
  }
}
