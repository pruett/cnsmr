import { db } from "@/db";
import { holders } from "@/db/schema/holders";

export async function getHolders() {
  return await db.select().from(holders);
}
