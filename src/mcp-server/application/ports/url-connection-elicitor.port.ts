export interface UrlElicitationRequest {
  readonly elicitationId: string;
  readonly message: string;
  readonly url: string;
}

// The URL-mode elicitation of the MCP spec, for a client that declared it. It never carries a secret: only the link.
export interface UrlConnectionElicitor {
  readonly supported: () => boolean;
  // True when the human accepted to open the link; a refusal or a failure is false and never an error.
  readonly request: (request: UrlElicitationRequest) => Promise<boolean>;
  readonly complete: (elicitationId: string) => Promise<void>;
}
