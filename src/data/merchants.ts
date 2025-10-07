import { db } from "@/db";
import { merchants } from "@/db/schema/merchants";
import { eq } from "drizzle-orm";

export async function getMerchants() {
  return await db.select().from(merchants);
}

export async function getMerchant(id: string) {
  return await db.select().from(merchants).where(eq(merchants.id, id));
}
