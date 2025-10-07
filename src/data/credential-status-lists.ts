import { db } from "@/db";
import { credentialStatusLists } from "@/db/schema/credential-status-lists";
import { eq } from "drizzle-orm";

export async function getCredentialStatusListsByIssuerId(id: string) {
  return await db
    .select()
    .from(credentialStatusLists)
    .where(eq(credentialStatusLists.issuerId, id));
}
