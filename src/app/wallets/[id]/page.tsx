import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getHolderWithCredentials } from "@/data/holders";
import { auth } from "@/lib/auth";

interface WalletPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function Page({ params }: WalletPageProps) {
  return (
    <div className="container mx-auto p-8">
      {/* Header */}
      <div className="mb-8">
        <Suspense>
          <Header params={params} />
        </Suspense>
      </div>

      {/* Credentials Section */}
      <div>
        <Suspense>
          <Credentials params={params} />
        </Suspense>
      </div>

      {/* Wallet Actions */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-semibold mb-4">Wallet Actions</h3>
        <div className="flex gap-4">
          <button
            type="button"
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Add Credential
          </button>
          <button
            type="button"
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
          >
            Edit Wallet Name
          </button>
          <button
            type="button"
            className="px-4 py-2 bg-red-100 text-red-700 rounded hover:bg-red-200"
          >
            Delete Wallet
          </button>
        </div>
      </div>
    </div>
  );
}

async function Header({ params }: { params: Promise<{ id: string }> }) {
  // Check authentication
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }
  const { id } = await params;

  const walletData = await getHolderWithCredentials(id);

  if (!walletData) {
    notFound();
  }

  const { holder } = walletData;

  // Verify the user owns this wallet
  if (holder.userId !== session.user.id) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
        <p className="mt-2">You don't have permission to view this wallet.</p>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-3xl font-bold">{holder.name || "Unnamed Wallet"}</h1>
      <p className="text-gray-600 mt-2">Wallet ID: {holder.id}</p>
      <p className="text-sm text-gray-500 mt-1 font-mono break-all">
        DID: {holder.didIdentifier}
      </p>
    </>
  );
}

async function Credentials({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const walletData = await getHolderWithCredentials(id);

  if (!walletData) {
    notFound();
  }

  const { credentials } = walletData;

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-semibold">Credentials</h2>
        <span className="text-gray-600">
          {credentials.length} credential{credentials.length !== 1 ? "s" : ""}
        </span>
      </div>

      {credentials.length === 0 ? (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
          <p className="text-gray-500 mb-4">
            No credentials in this wallet yet
          </p>
          <p className="text-sm text-gray-400">
            Credentials will appear here when they are added to your wallet
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {credentials.map(({ credential, acquiredAt }) => (
            <div
              key={credential.id}
              className="border border-gray-300 rounded-lg p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">
                    Credential ID: {credential.credentialId}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Acquired: {acquiredAt?.toLocaleString() || "Unknown"}
                  </p>
                  {credential.validFrom && (
                    <p className="text-sm text-gray-500">
                      Valid from:{" "}
                      {new Date(credential.validFrom).toLocaleString()}
                    </p>
                  )}
                  {credential.validUntil && (
                    <p className="text-sm text-gray-500">
                      Valid until:{" "}
                      {new Date(credential.validUntil).toLocaleString()}
                    </p>
                  )}
                </div>
                <div className="ml-4">
                  <span className="inline-block px-3 py-1 text-sm bg-green-100 text-green-800 rounded-full">
                    Active
                  </span>
                </div>
              </div>

              {/* Raw Credential (collapsed by default) */}
              <details className="mt-4">
                <summary className="cursor-pointer text-sm text-blue-600 hover:text-blue-800">
                  View raw credential
                </summary>
                <pre className="mt-2 p-4 bg-gray-100 rounded text-xs overflow-x-auto">
                  {JSON.stringify(credential.rawCredential, null, 2)}
                </pre>
              </details>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
