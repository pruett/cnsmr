export async function GET(request: Request) {
  const schema = {
    $id: "https://cnsmr.com/schemas/purchase/v1.json",
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: "Purchase Credential Schema",
    description: "Schema for cnsmr purchase verification credentials",
    type: "object",
    properties: {
      "@context": {
        type: "array",
        contains: {
          type: "string",
          const: "https://www.w3.org/ns/credentials/v2",
        },
        minItems: 1,
      },
      type: {
        type: "array",
        contains: {
          type: "string",
          const: "PurchaseCredential",
        },
        items: {
          type: "string",
        },
      },
      credentialSubject: {
        type: "object",
        properties: {
          id: {
            type: "string",
            format: "uri",
          },
          purchaseDetails: {
            type: "object",
            properties: {
              orderId: {
                type: "string",
                pattern: "^ORD-[0-9-]+$",
              },
              orderDate: {
                type: "string",
                format: "date-time",
              },
              merchant: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  name: { type: "string" },
                },
                required: ["id", "name"],
              },
              items: {
                type: "array",
                minItems: 1,
                items: {
                  type: "object",
                  properties: {
                    productId: { type: "string" },
                    name: { type: "string" },
                    sku: { type: "string" },
                    quantity: { type: "integer", minimum: 1 },
                    unitPriceInCents: { type: "integer", minimum: 0 },
                    totalPriceInCents: { type: "integer", minimum: 0 },
                  },
                  required: [
                    "productId",
                    "name",
                    "quantity",
                    "unitPriceInCents",
                    "totalPriceInCents",
                  ],
                },
              },
              payment: {
                type: "object",
                properties: {
                  totalAmountInCents: { type: "integer", minimum: 0 },
                  currency: { type: "string", pattern: "^[A-Z]{3}$" },
                },
                required: ["totalAmountInCents", "currency"],
              },
            },
            required: ["orderId", "items", "payment"],
          },
          authenticity: {
            type: "object",
            properties: {
              verifiedByMerchant: { type: "boolean" },
              antiCounterfeit: { type: "boolean" },
              authorizedRetailer: { type: "boolean" },
            },
            required: ["verifiedByMerchant"],
          },
        },
        required: ["purchaseDetails", "authenticity"],
      },
    },
    required: ["@context", "type", "credentialSubject"],
  };

  return new Response(JSON.stringify(schema, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
    },
  });
}
