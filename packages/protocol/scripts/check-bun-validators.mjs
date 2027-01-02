// Run with Bun after building the protocol package.
import assert from "node:assert/strict";
import { validateWSOutboundMessage } from "@getpaseo/protocol/validation/ws-outbound";

const loadedBatches = () =>
  Object.keys(require.cache).filter((path) => /ws-outbound\.aot-\d+\.js$/.test(path));

assert.equal(validateWSOutboundMessage({ type: "pong" }).success, true);
assert.equal(loadedBatches().length, 1);

const lazy = await import("../dist/generated/validation/ws-outbound.aot-bun.js");
const eager = await import("../dist/generated/validation/ws-outbound.aot.js");
assert.equal(lazy.WSOutboundEnvelope, eager.WSOutboundEnvelope);
const tags = Object.keys(eager.SessionOutboundMessageValidators);
assert.deepEqual(Object.keys(lazy.SessionOutboundMessageValidators), tags);
for (const tag of tags) {
  assert.equal(
    lazy.SessionOutboundMessageValidators[tag],
    eager.SessionOutboundMessageValidators[tag],
    tag,
  );
}
console.log(`Verified ${tags.length} session validators across ${loadedBatches().length} batches`);
