"use server";

import { randomUUID } from "crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { holders } from "@/db/schema/holders";
import { auth } from "@/lib/auth";

export async function createWallet() {
  // Get current session
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized: No active session");
  }

  try {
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
        name: "My Wallet", // Default name, can be updated later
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
