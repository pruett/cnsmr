import { getMerchants } from "@/data/merchants";
import { createMerchant } from "./actions";
import Link from "next/link";

export default async function Page() {
  const merchants = await getMerchants();

  return (
    <>
      <form action={createMerchant}>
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

        <div>
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            className="border border-white"
          />
        </div>

        <button type="submit">Create Merchant</button>
      </form>
      <hr />
      <div>list all merchants:</div>
      <ul>
        {merchants.map((merchant) => (
          <li key={merchant.id}>
            <div className="border-l-2 border-l-white pl-4">
              <p>{merchant.name}</p>
              <p>{merchant.description}</p>
              <Link href={`/merchants/${merchant.id}/products`}>
                View Products
              </Link>
              <Link href={`/issuers/${merchant.issuerId}`}>
                View Issuer Info
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
