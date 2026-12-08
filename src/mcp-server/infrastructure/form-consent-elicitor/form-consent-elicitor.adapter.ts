import type { ConsentElicitor } from '#mcp-server/application/ports/consent-elicitor.port.ts';
import type { ElicitingServer } from '#mcp-server/application/ports/eliciting-server.port.ts';

const ANSWER_FIELD = 'answer';

// An empty `elicitation: {}` capability means form mode (the SDK's own backwards-compatible reading).
const supportsForm = (server: ElicitingServer): boolean => {
  const elicitation = server.getClientCapabilities()?.elicitation;
  return elicitation !== undefined && (elicitation.form !== undefined || elicitation.url === undefined);
};

// Asks the human through an MCP form elicitation. Only the closed answer set travels: no free text, no secret.
export const createFormConsentElicitor =
  (serverOf: () => ElicitingServer | undefined): ConsentElicitor =>
  async (form) => {
    const server = serverOf();
    if (server === undefined || !supportsForm(server)) {
      return 'unavailable';
    }
    try {
      const result = await server.elicitInput({
        mode: 'form',
        message: form.message,
        requestedSchema: {
          type: 'object',
          properties: {
            [ANSWER_FIELD]: {
              type: 'string',
              title: form.choices[0].label,
              oneOf: form.choices.map(({ answer, label }) => ({ const: answer, title: label })),
            },
          },
          required: [ANSWER_FIELD],
        },
      });
      if (result.action === 'decline') {
        return 'declined';
      }
      const answer = result.action === 'accept' ? result.content?.[ANSWER_FIELD] : undefined;
      return answer === 'granted' || answer === 'declined' ? answer : 'unavailable';
    } catch {
      return 'unavailable';
    }
  };
