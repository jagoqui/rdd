import type { PublishedAssets } from '#mcp-server/domain/published-contract/published-contract.model.ts';
import orchestrator from '#mcp-server/infrastructure/published-assets/orchestrator-contract.md?raw';
import verificationGate from '#mcp-server/infrastructure/published-assets/verification-gate.md?raw';

export const loadPublishedAssets = (): PublishedAssets => ({ orchestrator, verificationGate });
