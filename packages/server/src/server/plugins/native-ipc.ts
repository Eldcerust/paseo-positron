// Preloaded with `node --import` into the Node children of a native daemon.
import { attachNativeSidecarCodec } from "./native-sidecar-codec.js";

attachNativeSidecarCodec(process as unknown as Parameters<typeof attachNativeSidecarCodec>[0]);
