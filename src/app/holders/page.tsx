import { getHolders } from "@/data/holders";
import { createHolder } from "./actions";

export default async function Page() {
  const holders = await getHolders();

  return (
    <>
      <form action={createHolder}>
        <div>
          <label htmlFor="name">Name</label>
          <input
            type="text"
            id="name"
            name="name"
            required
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
              <p>Name: {holder.name}</p>
              <p>ID: {holder.id}</p>
              <p>DID: {holder.didIdentifier}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
