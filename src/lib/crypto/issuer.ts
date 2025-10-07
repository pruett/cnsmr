import * as Ed25519Multikey from "@digitalbazaar/ed25519-multikey";

export function generateIssuerKeyPair(id: string) {
  return Ed25519Multikey.generate({
    id,
  });
}
