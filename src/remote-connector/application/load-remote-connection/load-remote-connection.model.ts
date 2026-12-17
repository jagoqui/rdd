import type { ConnectorModuleLoader } from '#remote-connector/application/ports/connector-module-loader.port.ts';
import type { RemoteConnection } from '#remote-connector/application/remote-connection/remote-connection.model.ts';

// What the factory of a connector module receives: where the server works and the environment it runs in.
export interface ConnectorContext {
  readonly workspace: string;
  readonly env: Readonly<Record<string, string | undefined>>;
}

export interface LoadRemoteConnectionRequest {
  // The value of `RDD_REMOTE_CONNECTOR`.
  readonly reference: string | undefined;
  // The platform that will load the module; it decides what an absolute path is.
  readonly platform: NodeJS.Platform;
  readonly context: ConnectorContext;
  readonly loader: ConnectorModuleLoader;
}

export type ConnectorRefusalReason =
  | 'not_absolute'
  | 'unsupported_url'
  | 'load_failed'
  | 'export_missing'
  | 'factory_failed'
  | 'connection_invalid';

export type LoadRemoteConnectionOutcome =
  | { readonly kind: 'local' }
  | { readonly kind: 'remote'; readonly connection: RemoteConnection }
  | { readonly kind: 'refused'; readonly reason: ConnectorRefusalReason; readonly detail: string };
