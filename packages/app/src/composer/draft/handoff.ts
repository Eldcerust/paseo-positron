// A prepared creation already sent the prompt. Observing its result does
// not require a hydrated draft, a model catalog, or a new client request.
export function canObserveCreation(
  pending: { agentCreation?: unknown; clientMessageId: string } | null,
  attempt: { clientMessageId: string } | null,
): boolean {
  return Boolean(pending?.agentCreation && pending.clientMessageId === attempt?.clientMessageId);
}
