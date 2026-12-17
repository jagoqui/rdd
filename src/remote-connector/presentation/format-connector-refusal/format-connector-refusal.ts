import type { LoadRemoteConnectionOutcome } from '#remote-connector/application/load-remote-connection/load-remote-connection.model.ts';

const PREFIX = 'rdd-mcp: remote connector refused';

type Refusal = Extract<LoadRemoteConnectionOutcome, { kind: 'refused' }>;

// What the module itself reported (a load or factory error) stays out: stdout belongs to the protocol and a message
// from third-party code may carry a token or a path. The other details are RDD's own findings.
const MODULE_REPORTED: ReadonlySet<Refusal['reason']> = new Set(['load_failed', 'factory_failed']);

export const formatConnectorRefusal = ({ reason, detail }: Refusal): string =>
  MODULE_REPORTED.has(reason) ? `${PREFIX} (${reason})\n` : `${PREFIX} (${reason}): ${detail}\n`;
