import type { CapabilitiesDeclaration } from '#review-capabilities/domain/capabilities-declaration/capabilities-declaration.model.ts';

export interface CapabilitiesDeclarationSource {
  readonly read: () => Promise<CapabilitiesDeclaration>;
}

export interface CapabilitiesPorts {
  readonly declaration: CapabilitiesDeclarationSource;
}
