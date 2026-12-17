import type { ConnectorGateway, ConnectorProbe } from '#remote-connector/application/ports/connector-probes.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type { WriteBackChannel } from '#shared/application/ports/write-back-channel.port.ts';

// What a connector module hands back: the session of the gateway and the probe that says whether the user's
// workspace is reachable. It has the shape of the server's `RemoteSession` plus the connector.
export interface RemoteConnection {
  readonly remote: {
    readonly mirror: RepositoryFs;
    readonly channel: WriteBackChannel;
    readonly gateway: ConnectorGateway;
    readonly stateRoot: string;
    readonly sync?: {
      readonly attempts: number;
      readonly intervalMs: number;
      readonly sleep: (ms: number) => Promise<void>;
    };
  };
  readonly connector: ConnectorProbe;
}
