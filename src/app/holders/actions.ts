"use server";

import { db } from "@/db";
import { holders } from "@/db/schema/holders";
import { revalidatePath } from "next/cache";

export async function createHolder(formData: FormData): Promise<void> {
  try {
    const didIdentifier = formData.get("didIdentifier") as string;
    const name = formData.get("name") as string;

    // Validate required fields
    if (!didIdentifier || didIdentifier.trim() === "") {
      throw new Error("DID Identifier is required");
    }

    // Basic DID format validation
    if (!didIdentifier.startsWith("did:")) {
      throw new Error(
        'DID Identifier must start with "did:" (e.g., did:example:holder123)',
      );
    }

    console.log(`🆔 Creating holder with DID: ${didIdentifier}`);

    // Create holder record
    const [holder] = await db
      .insert(holders)
      .values({
        didIdentifier,
        name: name || null,
        metadata: {},
      })
      .returning();

    console.log("✅ Successfully created holder:", holder.id);
    console.log(`📋 DID: ${holder.didIdentifier}`);

    revalidatePath("/holders");
  } catch (error) {
    // Handle specific error types
    if (error instanceof Error) {
      if (
        error.message.includes("duplicate key") ||
        error.message.includes("unique constraint")
      ) {
        console.error("❌ DID already exists:", error.message);
        throw new Error(
          "A holder with this DID already exists. Please use a different DID.",
        );
      }
    }

    console.error("❌ Failed to create holder:", error);
    throw error;
  }
}
