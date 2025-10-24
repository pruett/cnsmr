import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getHoldersByUserId } from "@/data/holders";
import { auth } from "@/lib/auth";
import { createWallet } from "./actions";

export default async function WalletsPage() {
  // Check authentication
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  // Get all wallets for this user
  const wallets = await getHoldersByUserId(session.user.id);

  return (
    <div className="container mx-auto p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">My Wallets</h1>
        <p className="text-gray-600 mt-2">
          Manage your credential wallets. You can create multiple wallets for
          different contexts.
        </p>
      </div>

      {/* Create Wallet Action */}
      <div className="mb-6">
        <form action={createWallet}>
          <button
            type="submit"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
          >
            + Create New Wallet
          </button>
        </form>
      </div>

      {/* Wallets List */}
      {wallets.length === 0 ? (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <h2 className="text-xl font-semibold text-gray-700 mb-2">
            No wallets yet
          </h2>
          <p className="text-gray-500 mb-6">
            Create your first wallet to start storing verifiable credentials
          </p>
          <form action={createWallet}>
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
            >
              Create Your First Wallet
            </button>
          </form>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {wallets.map((wallet) => (
            <Link
              key={wallet.id}
              href={`/wallets/${wallet.id}`}
              className="block border border-gray-300 rounded-lg p-6 hover:shadow-lg hover:border-blue-400 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold mb-2">
                    {wallet.name || "Unnamed Wallet"}
                  </h3>
                  <p className="text-sm text-gray-500 font-mono break-all">
                    {wallet.id}
                  </p>
                </div>
                <svg
                  className="w-6 h-6 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  Created: {wallet.createdAt?.toLocaleDateString() || "Unknown"}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Info Section */}
      <div className="mt-12 p-6 bg-blue-50 rounded-lg">
        <h3 className="font-semibold text-lg mb-2">Why multiple wallets?</h3>
        <ul className="text-sm text-gray-700 space-y-2">
          <li>
            • <strong>Privacy:</strong> Separate credentials for different
            contexts
          </li>
          <li>
            • <strong>Organization:</strong> Keep personal and work credentials
            separate
          </li>
          <li>
            • <strong>Security:</strong> Isolate high-value credentials
          </li>
          <li>
            • <strong>Flexibility:</strong> Different DIDs for different
            purposes
          </li>
        </ul>
      </div>
    </div>
  );
}
