export async function GET(request: Request) {
  const context = {
    "@context": ["https://www.w3.org/ns/credentials/v2", "FIXME"],
    id: "https://api.cnsmr.com/v1/credentials/status/{uuid}",
    type: ["VerifiableCredential", "BitstringStatusListCredential"],
    issuer: "did:example:12345",
    validFrom: "2021-04-05T14:27:40Z",
    credentialSubject: {
      id: "https://api.cnsmr.com/v1/credentials/status/{uuid}#list",
      type: "BitstringStatusList",
      statusPurpose: "revocation",
      encodedList:
        "uH4sIAAAAAAAAA-3BMQEAAADCoPVPbQwfoAAAAAAAAAAAAAAAAAAAAIC3AYbSVKsAQAAA",
    },
    proof: {},
  };

  return new Response(JSON.stringify(context, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/ld+json",
    },
  });
}
