"use server";

import { db } from "@/db";
import { verifiableCredentials } from "@/db/schema/verifiable-credentials";
import { revalidatePath } from "next/cache";
import { v7 as uuidv7 } from "uuid";

function constructCredential({
  id,
  context,
  type,
  issuerId,
  subjectId,
  schemaId,
}: {
  id: string;
  context: string[];
  type: string[];
  issuerId: string;
  subjectId: string;
  schemaId: string;
}) {
  return {
    "@context": context,
    id,
    type,
    issuer: issuerId,
    subject: subjectId,
    schema: schemaId,
    issuanceDate: new Date().toISOString(),
  };
}

export async function createVerifiableCredential(
  formData: FormData,
): Promise<void> {
  try {
    const issuerId = formData.get("issuerId") as string;
    const subjectId = formData.get("subjectId") as string;
    const schemaId = formData.get("schemaId") as string;

    // Validate required fields
    if (!issuerId || issuerId.trim() === "") {
      throw new Error("Issuer is required");
    }

    // W3C VC 2.1 Required fields
    const id = uuidv7();
    const context = [
      "https://www.w3.org/ns/credentials/v2",
      "http://localhost:3000/contexts/credentials/v1",
    ];
    const type = ["VerifiableCredential", "CNSMRCredential"];

    const rawCredential = constructCredential({
      id,
      context,
      type,
      issuerId,
      subjectId,
      schemaId,
    });

    const [credential] = await db
      .insert(verifiableCredentials)
      .values({
        id,
        issuerId,
        subjectId: subjectId || undefined,
        schemaId: schemaId || undefined,
        rawCredential,
      })
      .returning();

    revalidatePath("/verifiable-credentials");
  } catch (error) {
    // Handle specific error types
    if (error instanceof Error) {
      if (
        error.message.includes("duplicate key") ||
        error.message.includes("unique constraint")
      ) {
        console.error("❌ Credential ID already exists:", error.message);
        throw new Error(
          "A credential with this ID already exists. Please choose a different ID.",
        );
      }
    }

    console.error("❌ Failed to create verifiable credential:", error);
    throw error;
  }
}
