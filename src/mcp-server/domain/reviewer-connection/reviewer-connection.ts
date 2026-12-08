import type { MissingCredentialStopBody } from '#mcp-server/domain/reviewer-connection/reviewer-connection.model.ts';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const reasonOf = (stop: unknown): unknown => {
  if (!isRecord(stop)) {
    return undefined;
  }
  const { reason } = stop;
  return reason;
};

// The START stop that says the reviewer backend is configured but has no key: the only stop a connection page can fix.
export const isMissingCredentialStop = (body: object): body is MissingCredentialStopBody => {
  const { action, reason_code: code, stop } = { action: undefined, reason_code: undefined, stop: undefined, ...body };
  return (
    action === 'stop' && code === 'reviewer_backend_unavailable' && reasonOf(stop) === 'reviewer_credential_missing'
  );
};

export const withConnectUrl = (body: MissingCredentialStopBody, url: string): MissingCredentialStopBody => ({
  ...body,
  stop: { ...body.stop, connect_url: url },
});
