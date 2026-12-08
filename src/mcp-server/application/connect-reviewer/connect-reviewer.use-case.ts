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
// A client that fails or refuses changes nothing: the link in the stop is the path that always works.
const elicitLink = async (
  { urlElicitor, newElicitationId }: ConnectReviewerDeps,
  { url, saved }: ConnectLink,
): Promise<void> => {
  if (!urlElicitor.supported()) {
    return;
  }
  const elicitationId = newElicitationId();
  if (await urlElicitor.request({ elicitationId, message: ELICITATION_MESSAGE, url })) {
    void saved.then(async (wasSaved) => {
      if (wasSaved) {
        await urlElicitor.complete(elicitationId);
      }
    });
  }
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
    await elicitLink(deps, link);
    return { ...outcome, body: withConnectUrl(outcome.body, link.url) };
  };
