"use server";

import { db } from "@/db";
import { credentialSchemas } from "@/db/schema/credential-schemas";
import { revalidatePath } from "next/cache";

export async function createCredentialSchema(
  formData: FormData,
): Promise<void> {
  try {
    const schemaUrl = formData.get("schemaUrl") as string;
    const schemaName = formData.get("schemaName") as string;
    const schemaVersion = formData.get("schemaVersion") as string;
    const schemaDefinition = formData.get("schemaDefinition") as string;

    const [schema] = await db
      .insert(credentialSchemas)
      .values({
        schemaUrl,
        schemaName,
        schemaVersion,
        schemaDefinition,
      })
      .returning();

    revalidatePath("/credential-schemas");
  } catch (error) {
    // Handle specific error types
    if (error instanceof Error) {
      if (
        error.message.includes("duplicate key") ||
        error.message.includes("unique constraint")
      ) {
        console.error("❌ Schema URL already exists:", error.message);
        throw new Error(
          "A credential schema with this URL already exists. Please choose a different URL.",
        );
      }
    }

    console.error("❌ Failed to create credential schema:", error);
    throw error;
  }
}
