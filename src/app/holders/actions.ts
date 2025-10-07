"use server";

import { db } from "@/db";
import { holders } from "@/db/schema/holders";
import { revalidatePath } from "next/cache";

export async function createHolder(formData: FormData): Promise<void> {
  try {
    const name = formData.get("name") as string;

    // Validate required fields
    if (!name || name.trim() === "") {
      throw new Error("Merchant name is required");
    }

    const [holder] = await db
      .insert(holders)
      .values({
        didIdentifier: `did:example:${name}`,
        name: name,
      })
      .returning();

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
          "A merchant with this name already exists. Please choose a different name.",
        );
      }
    }

    console.error("❌ Failed to create holder:", error);
    throw error;
  }
}
