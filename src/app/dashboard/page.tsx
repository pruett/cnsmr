import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getHoldersByUserId } from "@/data/holders";
import { auth } from "@/lib/auth";

export default async function Page() {
  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-4">Dashboard</h1>
      <Suspense>
        <Welcome />
      </Suspense>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Wallets Card */}
        <Link
          href="/wallets"
          className="block border border-gray-300 rounded-lg p-6 hover:shadow-lg hover:border-blue-400 transition-all"
        >
          <div className="flex items-start justify-between mb-4">
            <h2 className="text-xl font-semibold">My Wallets</h2>
          </div>
          <p className="text-gray-600 mb-2">
            Manage your credential wallets and stored credentials
          </p>
          <Suspense>
            <WalletInfo />
          </Suspense>
        </Link>

        {/* Credentials Card (placeholder) */}
        <div className="border border-gray-300 rounded-lg p-6 opacity-50">
          <div className="flex items-start justify-between mb-4">
            <h2 className="text-xl font-semibold">All Credentials</h2>
          </div>
          <p className="text-gray-600 mb-2">
            View all credentials across wallets
          </p>
          <p className="text-sm text-gray-500">Coming soon</p>
        </div>

        {/* Presentations Card (placeholder) */}
        <div className="border border-gray-300 rounded-lg p-6 opacity-50">
          <div className="flex items-start justify-between mb-4">
            <h2 className="text-xl font-semibold">Presentations</h2>
          </div>
          <p className="text-gray-600 mb-2">Share credentials with verifiers</p>
          <p className="text-sm text-gray-500">Coming soon</p>
        </div>
      </div>
    </div>
  );
}

async function WalletInfo() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  // Get user's wallets count
  const wallets = await getHoldersByUserId(session.user.id);

  return (
    <p className="text-2xl font-bold text-blue-600">
      {wallets.length} {wallets.length === 1 ? "wallet" : "wallets"}
    </p>
  );
}

async function Welcome() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return <p className="text-gray-600 mb-8">Welcome, {session.user.email}</p>;
}
