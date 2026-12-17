import type {
  ConnectorContext,
  ConnectorRefusalReason,
  LoadRemoteConnectionOutcome,
  LoadRemoteConnectionRequest,
} from '#remote-connector/application/load-remote-connection/load-remote-connection.model.ts';
import {
  findInvalidMember,
  isRemoteConnection,
} from '#remote-connector/application/remote-connection/check-remote-connection.ts';
import { parseConnectorReference } from '#remote-connector/domain/connector-reference/parse-connector-reference.ts';

const FACTORY_EXPORT = 'createRemoteConnection';
const MAX_DETAIL_LENGTH = 200;

type Factory = (context: ConnectorContext) => unknown;

const refused = (reason: ConnectorRefusalReason, detail: string): LoadRemoteConnectionOutcome => ({
  kind: 'refused',
  reason,
  detail,
});

// The detail ends up on one line of stderr: the first line of the message, bounded.
const FIRST_LINE_END = /\r?\n[\s\S]*$/;

const describe = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).replace(FIRST_LINE_END, '').slice(0, MAX_DETAIL_LENGTH);

const isFactory = (value: unknown): value is Factory => typeof value === 'function';

const factoryOf = (module: unknown): Factory | undefined => {
  const candidate = typeof module === 'object' && module !== null ? Reflect.get(module, FACTORY_EXPORT) : undefined;
  return isFactory(candidate) ? candidate : undefined;
};

// Without a reference the server is local. With one, anything short of a complete connection is a refusal: falling
// back to local state would write it where the caller expects a remote one (fail closed).
export const loadRemoteConnection = async ({
  reference,
  platform,
  context,
  loader,
}: LoadRemoteConnectionRequest): Promise<LoadRemoteConnectionOutcome> => {
  const parsed = parseConnectorReference(reference, platform);
  if (parsed.kind === 'absent') {
    return { kind: 'local' };
  }
  if (parsed.kind === 'invalid') {
    return refused(parsed.reason, parsed.value);
  }
  let module: unknown;
  try {
    module = await loader.load({ location: parsed.location, isUrl: parsed.isUrl });
  } catch (error) {
    return refused('load_failed', describe(error));
  }
  const factory = factoryOf(module);
  if (factory === undefined) {
    return refused('export_missing', FACTORY_EXPORT);
  }
  let built: unknown;
  try {
    built = await factory(context);
  } catch (error) {
    return refused('factory_failed', describe(error));
  }
  return isRemoteConnection(built)
    ? { kind: 'remote', connection: built }
    : refused('connection_invalid', String(findInvalidMember(built)));
};
