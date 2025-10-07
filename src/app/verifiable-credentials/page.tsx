import { getVerifiableCredentials } from "@/data/verifiable-credentials";
import { db } from "@/db";
import { credentialSchemas } from "@/db/schema/credential-schemas";
import { issuers } from "@/db/schema/issuers";
import { subjects } from "@/db/schema/subjects";
import { createVerifiableCredential } from "./actions";
import { MerchantProductSelect } from "./merchant-product-select";
import { products } from "@/db/schema/products";
import { merchants } from "@/db/schema/merchants";

export default async function Page() {
  const verifiableCredentialsList = await getVerifiableCredentials();
  const merchantsList = await db.select().from(merchants);
  const productsList = await db.select().from(products);
  const schemasList = await db.select().from(credentialSchemas);

  return (
    <>
      <form action={createVerifiableCredential}>
        <MerchantProductSelect
          merchantsList={merchantsList}
          productsList={productsList}
        />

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

        <button type="submit">Create Verifiable Credential</button>
      </form>
      <hr />
      <div>list all verifiable credentials:</div>
      <ul className="flex flex-col gap-4">
        {verifiableCredentialsList.map((credential) => (
          <li key={credential.id}>
            <div className="border-l-2 border-l-white pl-4">
              <p>ID: {credential.id}</p>
              <p>Name: {credential.name}</p>
              <p>Credential ID: {credential.credentialId}</p>
              <pre>
                <code>{JSON.stringify(credential, null, 2)}</code>
              </pre>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
