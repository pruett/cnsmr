import { getProductsByMerchantId } from "@/data/products";
import { getMerchants } from "@/data/merchants";
import { createProduct } from "./actions";
import Link from "next/link";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  const { id } = await params;

  const products = await getProductsByMerchantId(id);
  const merchants = await getMerchants();

  return (
    <>
      <Link href={`/merchants/${id}`}>Back to merchant</Link>
      <h1>Creating product for merchant: {id}...</h1>
      <form action={createProduct}>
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

        <div>
          <label htmlFor="priceInCents">Price (in cents)</label>
          <input
            type="number"
            id="priceInCents"
            name="priceInCents"
            required
            min="0"
            className="border border-white"
          />
        </div>

        <input type="hidden" name="merchantId" value={id} />

        <button type="submit">Create Product</button>
      </form>
      <hr />
      <div>list all products:</div>
      <ul>
        {products.map((product) => (
          <li key={product.id}>
            <div className="border-l-2 border-l-white pl-4">
              <p>{product.name}</p>
              <p>{product.description}</p>
              <p>Merchant ID: {product.merchantId}</p>
              <p>
                Price: ${((product.priceInCents as number) / 100).toFixed(2)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
