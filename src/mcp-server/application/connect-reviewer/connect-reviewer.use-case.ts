import type { ReviewCommandRunner } from '#mcp-server/application/ports/review-command-runner.port.ts';
import type { ConnectLink, ReviewerConnection } from '#mcp-server/application/ports/reviewer-connection.port.ts';
import type { UrlConnectionElicitor } from '#mcp-server/application/ports/url-connection-elicitor.port.ts';
import { isMissingCredentialStop, withConnectUrl } from '#mcp-server/domain/reviewer-connection/reviewer-connection.ts';

interface ConnectReviewerDeps {
  readonly run: ReviewCommandRunner;
  readonly connect: ReviewerConnection;
  readonly urlElicitor: UrlConnectionElicitor;
  readonly newElicitationId: () => string;
}

const ELICITATION_MESSAGE =
  'Connect your reviewer provider: open the link to store its API key in this computer keychain. The key never passes through the chat.';

const openLink = async (connect: ReviewerConnection): Promise<ConnectLink | undefined> => {
  try {
    return await connect();
  } catch {
    return undefined;
  }
};

// Asks the client to open the link in URL mode and, once the key is saved, tells it the elicitation is complete.
// It runs beside START and is never awaited: a client that is silent, fails or refuses must not delay the stop, whose
// link is the path that always works.
const elicitLink = ({ urlElicitor, newElicitationId }: ConnectReviewerDeps, { url, saved }: ConnectLink): void => {
  if (!urlElicitor.supported()) {
    return;
  }
  const elicitationId = newElicitationId();
  void urlElicitor.request({ elicitationId, message: ELICITATION_MESSAGE, url }).then(async (accepted) => {
    if (accepted && (await saved)) {
      await urlElicitor.complete(elicitationId);
    }
  });
};

// RF-T6: when START stops because the reviewer has no key, the server opens its local connection page and the stop
// carries the link, so a client with only tools still reaches it. The key is never asked here, only the link is given.
export const connectReviewer =
  (deps: ConnectReviewerDeps): ReviewCommandRunner =>
  async (command) => {
    const outcome = await deps.run(command);
    if (!isMissingCredentialStop(outcome.body)) {
      return outcome;
    }
    const link = await openLink(deps.connect);
    if (link === undefined) {
      return outcome;
    }
    elicitLink(deps, link);
    return { ...outcome, body: withConnectUrl(outcome.body, link.url) };
  };
