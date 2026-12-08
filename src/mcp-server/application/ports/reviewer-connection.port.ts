// A one-time page where the human gives the reviewer key to the server, outside the MCP wire.
// `saved` settles once: true after the key was stored, false when the page closed without it.
export interface ConnectLink {
  readonly url: string;
  readonly saved: Promise<boolean>;
}

// Opens the page lazily and returns the same link while it is still open.
export type ReviewerConnection = () => Promise<ConnectLink>;
