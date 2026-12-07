import type { ResourceOutcome, ResourcePorts } from '#mcp-server/application/read-resource/read-resource.model.ts';
import {
  DIGEST_URI,
  ORCHESTRATOR_URI,
  VERIFICATION_GATE_URI,
} from '#mcp-server/domain/resource-uri/resource-uri.constants.ts';
import { schemaNameOfUri } from '#mcp-server/domain/resource-uri/resource-uri.ts';

const UNKNOWN: ResourceOutcome = { kind: 'unknown' };

const found = (uri: string, mimeType: string, text: string): ResourceOutcome => ({
  kind: 'found',
  uri,
  mimeType,
  text,
});

const readSchema = async ({ run, schemaNames }: ResourcePorts, uri: string): Promise<ResourceOutcome> => {
  const name = schemaNameOfUri(uri);
  if (name === undefined || !schemaNames.includes(name)) {
    return UNKNOWN;
  }
  const { isError, body } = await run(['schema', `--name=${name}`]);
  return isError ? UNKNOWN : found(uri, 'application/json', JSON.stringify(body, null, 2));
};

// Schema bodies always come through the `schema` verb, so the resource and the verb cannot drift apart.
export const readResource = async (ports: ResourcePorts, uri: string): Promise<ResourceOutcome> => {
  const { contract } = ports;
  switch (uri) {
    case ORCHESTRATOR_URI:
      return found(uri, 'text/markdown', contract.orchestrator);
    case VERIFICATION_GATE_URI:
      return found(uri, 'text/markdown', contract.verificationGate);
    case DIGEST_URI:
      return found(uri, 'text/plain', contract.digest);
    default:
      return readSchema(ports, uri);
  }
};
