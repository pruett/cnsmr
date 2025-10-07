"use server";

import { db } from "@/db";
import { products } from "@/db/schema/products";
import { subjects } from "@/db/schema/subjects";
import { revalidatePath } from "next/cache";

export async function createProduct(formData: FormData): Promise<void> {
  try {
    const name = formData.get("name") as string;
    const description = formData.get("description") as string;
    const priceInCents = Number.parseInt(
      formData.get("priceInCents") as string,
    );
    const merchantId = formData.get("merchantId") as string;

    // Validate required fields
    if (!name || name.trim() === "") {
      throw new Error("Product name is required");
    }

    if (Number.isNaN(priceInCents) || priceInCents < 0) {
      throw new Error("Valid price is required");
    }

    if (!merchantId || merchantId.trim() === "") {
      throw new Error("Merchant is required");
    }

    // Step 1: Create a subject for this product
    const productSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const [subject] = await db
      .insert(subjects)
      .values({
        identifier: `urn:product:${productSlug}`,
        name: name,
        subjectType: "product",
        metadata: {
          description: description || null,
        },
      })
      .returning();

    // Step 2: Create the product with the subject reference
    const [product] = await db
      .insert(products)
      .values({
        merchantId,
        subjectId: subject.id,
        name,
        description: description || null,
        priceInCents,
      })
      .returning();

    console.log("✅ Successfully created subject:", subject.id);
    console.log("✅ Successfully created product:", product.id);

    revalidatePath("/products");
  } catch (error) {
    console.error("❌ Failed to create product:", error);
    throw error;
  }
}
