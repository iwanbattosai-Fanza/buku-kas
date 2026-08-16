import { StockClient } from "@/components/stock-client";
import { toNumber } from "@/lib/format";
import { listProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function StockPage() {
  const products = await listProducts();
  return (
    <StockClient
      products={products.map((product) => ({
        id: product.id,
        name: product.name,
        sku: product.sku,
        unit: product.unit,
        stock: product.stock,
        minStock: product.minStock,
        costPrice: toNumber(product.costPrice),
        sellPrice: toNumber(product.sellPrice),
      }))}
    />
  );
}
