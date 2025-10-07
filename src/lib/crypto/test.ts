import * as Ed25519Multikey from "@digitalbazaar/ed25519-multikey";

const edKeyPair = await Ed25519Multikey.generate({
  id: "did:web:cnsmr:merchant:123",
});

console.log(edKeyPair);
