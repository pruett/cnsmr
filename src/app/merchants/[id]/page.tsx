import { getMerchant } from "@/data/merchants";
import Link from "next/link";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  const [merchant] = await getMerchant(id);

  return (
    <>
      <Link href={"/merchants"}>See all merchants</Link>
      <div className="border-l-2 border-l-white pl-4">
        <p>{merchant.name}</p>
        <p>{merchant.description}</p>
        <Link href={`/merchants/${merchant.id}/products`}>View Products</Link>
        <Link href={`/issuers/${merchant.issuerId}`}>View Issuer Info</Link>
      </div>
    </>
  );
}
