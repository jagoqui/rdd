import { createHash } from 'node:crypto';

import {
  ASSET_SEPARATOR,
  DIGEST_HEADER_NAME,
  DIGEST_PREFIX,
} from '#mcp-server/domain/published-contract/published-contract.constants.ts';
import type {
  PublishedAssets,
  PublishedContract,
} from '#mcp-server/domain/published-contract/published-contract.model.ts';

const digestOf = ({ orchestrator, verificationGate }: PublishedAssets): string =>
  `${DIGEST_PREFIX}${createHash('sha256')
    .update(`${orchestrator}${ASSET_SEPARATOR}${verificationGate}${ASSET_SEPARATOR}`)
    .digest('hex')}`;

// The digest covers the bytes as authored; the header line is added after, so a client copies it from what it read.
export const buildPublishedContract = (assets: PublishedAssets): PublishedContract => {
  const digest = digestOf(assets);
  const withHeader = (text: string): string => `${DIGEST_HEADER_NAME}: ${digest}\n\n${text}`;
  return {
    digest,
    orchestrator: withHeader(assets.orchestrator),
    verificationGate: withHeader(assets.verificationGate),
  };
};
