import { Suspense } from "react";
import { getVerifiableCredentials } from "@/data/verifiable-credentials";
import { db } from "@/db";
import { credentialSchemas } from "@/db/schema/credential-schemas";
import { merchants } from "@/db/schema/merchants";
import { products } from "@/db/schema/products";
import { createVerifiableCredential } from "./actions";
import { MerchantProductSelect } from "./merchant-product-select";

export default async function Page() {
  return (
    <>
      <form action={createVerifiableCredential}>
        <Suspense fallback={<div>Loading merchants / product select...</div>}>
          <MerchantProductSelectLocal />
        </Suspense>

        <Suspense fallback={<div>Loading schemas...</div>}>
          <SchemaSelect />
        </Suspense>

        <button type="submit">Create Verifiable Credential</button>
      </form>
      <hr />
      <div>list all verifiable credentials:</div>
      <Suspense fallback={<div>Loading credentials list...</div>}>
        <VerifiableCredentialsList />
      </Suspense>
    </>
  );
}

async function VerifiableCredentialsList() {
  const verifiableCredentialsList = await getVerifiableCredentials();

  return (
    <ul className="flex flex-col gap-4">
      {verifiableCredentialsList.map((credential) => (
        <li key={credential.id}>
          <div className="border-l-2 border-l-white pl-4">
            <p>ID: {credential.id}</p>
            <p>IssuerId: {credential.issuerId}</p>
            <pre>
              <code>{JSON.stringify(credential, null, 2)}</code>
            </pre>
          </div>
        </li>
      ))}
    </ul>
  );
}

async function MerchantProductSelectLocal() {
  const merchantsList = await db.select().from(merchants);
  const productsList = await db.select().from(products);

  return (
    <MerchantProductSelect
      merchantsList={merchantsList}
      productsList={productsList}
    />
  );
}

async function SchemaSelect() {
  const schemasList = await db.select().from(credentialSchemas);

  return (
    <div>
      <label htmlFor="schemaId">Schema (Optional)</label>
      <select id="schemaId" name="schemaId" className="border border-white">
        <option value="">Select a schema</option>
        {schemasList.map((schema) => (
          <option key={schema.id} value={schema.id}>
            {schema.schemaName}
          </option>
        ))}
      </select>
    </div>
  );
}
