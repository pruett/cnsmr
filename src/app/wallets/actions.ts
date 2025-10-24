"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { holders } from "@/db/schema/holders";
import { randomUUID } from "crypto";

export async function createWallet(formData?: FormData) {
  // Get current session
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized: No active session");
  }

  try {
    // Get wallet name from form data if provided, otherwise use default
    const walletName = formData?.get("name")?.toString() || "My Wallet";

    // Generate a unique wallet ID and DID identifier
    const walletId = randomUUID();
    const didIdentifier = `did:web:cnsmr.com:users:${session.user.id}:wallets:${walletId}`;

    // Create the holder/wallet record
    const [newHolder] = await db
      .insert(holders)
      .values({
        id: walletId,
        userId: session.user.id,
        didIdentifier,
        name: walletName,
        metadata: {},
      })
      .returning();

    console.log("Created wallet:", newHolder);

    // Redirect to the new wallet's dashboard
    redirect(`/wallets/${newHolder.id}`);
  } catch (error) {
    console.error("Error creating wallet:", error);
    throw error;
  }
}
