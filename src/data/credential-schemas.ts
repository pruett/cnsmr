import { db } from "@/db";
import { credentialSchemas } from "@/db/schema/credential-schemas";

export async function getCredentialSchemas() {
  return await db.select().from(credentialSchemas);
}
