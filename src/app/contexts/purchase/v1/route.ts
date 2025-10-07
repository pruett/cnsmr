export async function GET(request: Request) {
  const context = {
    "@context": {
      "@version": 1.1,
      "@vocab": "https://cnsmr.com/vocab#",
      PurchaseCredential: {
        "@id": "https://cnsmr.com/vocab#PurchaseCredential",
      },
      purchaseDetails: {
        "@id": "https://cnsmr.com/vocab#purchaseDetails",
        "@type": "@id",
      },
      orderId: {
        "@id": "https://cnsmr.com/vocab#orderId",
        "@type": "http://www.w3.org/2001/XMLSchema#string",
      },
      items: {
        "@id": "https://cnsmr.com/vocab#items",
        "@container": "@list",
      },
      authenticity: {
        "@id": "https://cnsmr.com/vocab#authenticity",
        "@type": "@id",
      },
      verifiedByMerchant: {
        "@id": "https://cnsmr.com/vocab#verifiedByMerchant",
        "@type": "http://www.w3.org/2001/XMLSchema#boolean",
      },
    },
  };

  return new Response(JSON.stringify(context, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/ld+json",
    },
  });
}
