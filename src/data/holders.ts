import { eq } from "drizzle-orm";
import { db } from "@/db";
import { holders } from "@/db/schema/holders";
import { holderCredentials } from "@/db/schema/holder-credentials";
import { verifiableCredentials } from "@/db/schema/verifiable-credentials";

export async function getHolders() {
  return await db.select().from(holders);
}

export async function getHolderById(id: string) {
  const [holder] = await db.select().from(holders).where(eq(holders.id, id));
  return holder;
}

export async function getHoldersByUserId(userId: string) {
  return await db.select().from(holders).where(eq(holders.userId, userId));
}

export async function getHolderWithCredentials(holderId: string) {
  const holder = await getHolderById(holderId);

  if (!holder) {
    return null;
  }

  // Get all credentials for this holder
  const credentials = await db
    .select({
      credential: verifiableCredentials,
      acquiredAt: holderCredentials.acquiredAt,
    })
    .from(holderCredentials)
    .innerJoin(
      verifiableCredentials,
      eq(holderCredentials.credentialId, verifiableCredentials.id)
    )
    .where(eq(holderCredentials.holderId, holderId))
    .orderBy(holderCredentials.acquiredAt);

  return {
    holder,
    credentials,
  };
}
