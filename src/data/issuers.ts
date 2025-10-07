import { db } from "@/db";
import { issuers } from "@/db/schema/issuers";
import { eq } from "drizzle-orm";

export async function getIssuer(id: string) {
  // Fetch issuer from database
  const [issuer] = await db
    .select()
    .from(issuers)
    .where(eq(issuers.id, id))
    .limit(1);

  return issuer;
}
