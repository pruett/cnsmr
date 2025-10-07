import { getCredentialStatusListsByIssuerId } from "@/data/credential-status-lists";
import { getIssuer } from "@/data/issuers";
import { notFound } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;

  const issuer = await getIssuer(id);
  const credentialStatusLists = await getCredentialStatusListsByIssuerId(
    issuer.id,
  );

  // Handle not found
  if (!issuer) {
    notFound();
  }

  return (
    <div>
      <h1>Issuer Details</h1>

      <h2>Basic Information</h2>
      <dl>
        <dt>ID:</dt>
        <dd>{issuer.id}</dd>

        <dt>DID:</dt>
        <dd>{issuer.did}</dd>

        <dt>Name:</dt>
        <dd>{issuer.name || "N/A"}</dd>

        <dt>Description:</dt>
        <dd>{issuer.description || "N/A"}</dd>

        <dt>Status:</dt>
        <dd>{issuer.status}</dd>

        <dt>Created At:</dt>
        <dd>{issuer.createdAt?.toISOString()}</dd>

        <dt>Updated At:</dt>
        <dd>{issuer.updatedAt?.toISOString()}</dd>
      </dl>

      <h2>Public Keys</h2>
      <pre>{JSON.stringify(issuer.publicKeys, null, 2)}</pre>

      <h2>Metadata</h2>
      <pre>{JSON.stringify(issuer.metadata, null, 2)}</pre>

      <h2>Credential Status Lists</h2>
      <pre>{JSON.stringify(credentialStatusLists, null, 2)}</pre>
    </div>
  );
}
