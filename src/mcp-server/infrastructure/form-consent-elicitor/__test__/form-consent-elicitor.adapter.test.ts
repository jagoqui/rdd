import type { ClientCapabilities } from '@modelcontextprotocol/sdk/types.js';
import type { ElicitingServer } from '#mcp-server/application/ports/eliciting-server.port.ts';
import type { ConsentForm } from '#mcp-server/domain/consent-form/consent-form.model.ts';
import { createFormConsentElicitor } from '#mcp-server/infrastructure/form-consent-elicitor/form-consent-elicitor.adapter.ts';

const form: ConsentForm = {
  message: 'Review?',
  choices: [
    { answer: 'granted', label: 'Yes', effect: 'e', command: ['review.start'] },
    { answer: 'declined', label: 'No', effect: 'e', command: ['review.start'] },
  ],
};

const serverOf = (elicitation: ClientCapabilities['elicitation'], elicitInput = vi.fn()) =>
  ({
    getClientCapabilities: () => (elicitation === undefined ? {} : { elicitation }),
    elicitInput,
  }) satisfies ElicitingServer;

describe('createFormConsentElicitor', () => {
  it('is unavailable before the server exists', async () => {
    await expect(createFormConsentElicitor(() => undefined)(form)).resolves.toBe('unavailable');
  });

  it.each([
    ['declares no elicitation', undefined],
    ['declares only url mode', { url: {} }],
  ])('is unavailable for a client that %s, without asking', async (_name, elicitation) => {
    const elicitInput = vi.fn();

    await expect(createFormConsentElicitor(() => serverOf(elicitation, elicitInput))(form)).resolves.toBe(
      'unavailable',
    );

    expect(elicitInput).not.toHaveBeenCalled();
  });

  it.each([
    ['form mode', { form: {} }],
    ['an empty elicitation capability', {}],
  ])('asks a closed two-answer form of a client with %s', async (_name, elicitation) => {
    const elicitInput = vi.fn().mockResolvedValue({ action: 'accept', content: { answer: 'granted' } });

    await expect(createFormConsentElicitor(() => serverOf(elicitation, elicitInput))(form)).resolves.toBe('granted');

    expect(elicitInput).toHaveBeenCalledExactlyOnceWith({
      mode: 'form',
      message: 'Review?',
      requestedSchema: {
        type: 'object',
        properties: {
          answer: {
            type: 'string',
            title: 'Yes',
            oneOf: [
              { const: 'granted', title: 'Yes' },
              { const: 'declined', title: 'No' },
            ],
          },
        },
        required: ['answer'],
      },
    });
  });

  it.each([
    ['a declined answer', { action: 'accept', content: { answer: 'declined' } }, 'declined'],
    ['a decline of the form', { action: 'decline' }, 'declined'],
    ['a cancel', { action: 'cancel' }, 'unavailable'],
    ['an answer outside the set', { action: 'accept', content: { answer: 'maybe' } }, 'unavailable'],
    ['an accept without content', { action: 'accept' }, 'unavailable'],
  ])('maps %s', async (_name, result, expected) => {
    const server = serverOf({ form: {} }, vi.fn().mockResolvedValue(result));

    await expect(createFormConsentElicitor(() => server)(form)).resolves.toBe(expected);
  });

  it('falls back to the relay when the client fails the request', async () => {
    const server = serverOf({ form: {} }, vi.fn().mockRejectedValue(new Error('closed')));

    await expect(createFormConsentElicitor(() => server)(form)).resolves.toBe('unavailable');
  });
});
