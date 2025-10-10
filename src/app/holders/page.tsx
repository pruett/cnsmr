import { getHolders } from "@/data/holders";
import { createHolder } from "./actions";

export default async function Page() {
  const holders = await getHolders();

  return (
    <>
      <form action={createHolder}>
        <div>
          <label htmlFor="didIdentifier">DID Identifier</label>
          <input
            type="text"
            id="didIdentifier"
            name="didIdentifier"
            required
            placeholder="did:example:holder123"
            className="border border-white"
          />
        </div>

        <div>
          <label htmlFor="name">Name</label>
          <input
            type="text"
            id="name"
            name="name"
            placeholder="John Doe"
            className="border border-white"
          />
        </div>

        <button type="submit">Create Holder</button>
      </form>
      <hr />
      <div>list all holders:</div>
      <ul className="flex flex-col gap-4">
        {holders.map((holder) => (
          <li key={holder.id}>
            <div className="border-l-2 border-l-white pl-4">
              <p>
                <strong>DID:</strong> {holder.didIdentifier}
              </p>
              {holder.name && (
                <p>
                  <strong>Name:</strong> {holder.name}
                </p>
              )}
              <p>
                <strong>Created:</strong>{" "}
                {holder.createdAt?.toLocaleString() || "N/A"}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
