export type ReleaseChannel = 'stable' | 'prerelease';

export type ConsentChannel = 'elicitation' | 'relay';

export interface ReviewerBackendDeclaration {
  readonly id: 'llm-api';
  readonly credentialConfigured: boolean;
}

export interface CapabilitiesDeclaration {
  readonly packageName: string;
  readonly packageVersion: string;
  readonly releaseChannel: ReleaseChannel;
  readonly buildId: string;
  readonly executableSha256: string;
  readonly reviewerBackend: ReviewerBackendDeclaration;
  readonly consentChannel: ConsentChannel;
}
