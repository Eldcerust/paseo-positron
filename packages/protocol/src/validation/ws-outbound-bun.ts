import {
  SessionOutboundMessageValidators,
  WSOutboundEnvelope,
} from "../generated/validation/ws-outbound.aot-bun.js";
import { createOutboundValidator } from "./ws-outbound-shared.js";

export const validateWSOutboundMessage = createOutboundValidator(
  WSOutboundEnvelope,
  SessionOutboundMessageValidators,
);
