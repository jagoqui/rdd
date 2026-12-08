import type { ConsentElicitor } from '#mcp-server/application/ports/consent-elicitor.port.ts';
import type { ReviewCommandRunner } from '#mcp-server/application/ports/review-command-runner.port.ts';
import { toConsentForm } from '#mcp-server/domain/consent-form/to-consent-form/to-consent-form.ts';

interface ElicitConsentDeps {
  // Runs the agent's own commands; a granted consent through it records the relay channel.
  readonly run: ReviewCommandRunner;
  // Runs only what the human answered through the form; it records the elicitation channel. The agent never reaches it.
  readonly runElicited: ReviewCommandRunner;
  readonly elicit: ConsentElicitor;
}

// RF-C4: when a START answers a consent prompt and the client can show a form, the human answers it directly and the
// provider-issued invocation of that choice runs, so the agent never relays the decision. Any other outcome, and any
// form the client cannot answer, leaves the prompt untouched for the relay.
export const elicitConsent =
  ({ run, runElicited, elicit }: ElicitConsentDeps): ReviewCommandRunner =>
  async (command) => {
    const outcome = await run(command);
    const form = toConsentForm(outcome.body);
    if (form === undefined) {
      return outcome;
    }
    const answer = await elicit(form);
    const chosen = form.choices.find((choice) => choice.answer === answer);
    return chosen === undefined ? outcome : runElicited(chosen.command);
  };
