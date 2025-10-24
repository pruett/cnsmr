import { eq } from "drizzle-orm";
import { db } from "@/db";
import { verifiableCredentials } from "@/db/schema/verifiable-credentials";

export async function getVerifiableCredentials() {
  return await db.select().from(verifiableCredentials);
}

export async function getVerifiableCredential(id: string) {
  const [credential] = await db
    .select()
    .from(verifiableCredentials)
    .where(eq(verifiableCredentials.id, id))
    .limit(1);

  return credential;
}
