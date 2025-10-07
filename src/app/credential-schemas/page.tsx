import { getCredentialSchemas } from "@/data/credential-schemas";
import { createCredentialSchema } from "./actions";

export default async function Page() {
  const credentialSchemas = await getCredentialSchemas();
  const response = await fetch("http://localhost:3000/schemas/purchase");
  const purchaseSchema = await response.json();

  return (
    <>
      <form action={createCredentialSchema}>
        <div>
          <label htmlFor="schemaUrl">Schema Url</label>
          <input
            type="text"
            id="schemaUrl"
            name="schemaUrl"
            placeholder="https://cnsmr.app/schemas/...json"
            required
            className="border border-white"
          />
        </div>

        <div>
          <label htmlFor="schemaName">Schema Name</label>
          <input
            type="text"
            id="schemaName"
            name="schemaName"
            required
            className="border border-white"
          />
        </div>

        <div>
          <label htmlFor="schemaVersion">Schema Version</label>
          <input
            type="text"
            id="schemaVersion"
            name="schemaVersion"
            placeholder="1.0"
            required
            className="border border-white"
          />
        </div>

        <div>
          <label htmlFor="schemaDefinition">Schema Definition</label>
          <select
            id="schemaDefinition"
            name="schemaDefinition"
            required
            className="border border-white"
          >
            <option value="">Select a schema definition</option>
            {[purchaseSchema].map((schema) => (
              <option key={schema.title} value={schema}>
                {schema.title}
              </option>
            ))}
          </select>
        </div>

        <button type="submit">Create Credential Schema</button>
      </form>
      <hr />
      <div>list all credential schemas:</div>
      <ul className="flex flex-col gap-4">
        {credentialSchemas.map((schema) => (
          <li key={schema.id}>
            <div className="border-l-2 border-l-white pl-4">
              <p>id: {schema.id}</p>
              <pre>
                <code>{JSON.stringify(schema, null, 2)}</code>
              </pre>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
