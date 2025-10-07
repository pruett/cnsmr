import { db } from "@/db";
import { products } from "@/db/schema/products";
import { eq } from "drizzle-orm";

export async function getProducts() {
  return await db.select().from(products);
}

export async function getProductsByMerchantId(merchantId: string) {
  return await db
    .select()
    .from(products)
    .where(eq(products.merchantId, merchantId));
}
