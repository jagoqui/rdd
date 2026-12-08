import type { ConsentForm, ConsentFormChoice } from '#mcp-server/domain/consent-form/consent-form.model.ts';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isText = (value: unknown): value is string => typeof value === 'string';

const toChoice = (value: unknown): ConsentFormChoice | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { answer, label, effect, invocation } = value;
  if (!isRecord(invocation)) {
    return undefined;
  }
  const { operation, arguments: args } = invocation;
  if (
    (answer !== 'granted' && answer !== 'declined') ||
    !isText(label) ||
    !isText(effect) ||
    !isText(operation) ||
    !Array.isArray(args)
  ) {
    return undefined;
  }
  const tokens = args.map((argument: unknown) => {
    if (!isRecord(argument)) {
      return undefined;
    }
    const { token } = argument;
    return token;
  });
  return tokens.every(isText) ? { answer, label, effect, command: [operation, ...tokens] } : undefined;
};

// Reads the consent envelope the START use case returned; anything else is not a prompt to elicit.
export const toConsentForm = (body: unknown): ConsentForm | undefined => {
  if (!isRecord(body)) {
    return undefined;
  }
  const { action, headline, reason, value, risk_evidence: evidence, choices } = body;
  if (action !== 'consent_required' || !Array.isArray(choices)) {
    return undefined;
  }
  const [first, second, ...rest] = choices.map(toChoice);
  if (!isText(headline) || !isText(reason) || !isText(value) || !Array.isArray(evidence)) {
    return undefined;
  }
  if (first === undefined || second === undefined || rest.length > 0) {
    return undefined;
  }
  const lines = [
    headline,
    reason,
    value,
    ...evidence.filter(isText),
    ...[first, second].map((c) => `${c.label}: ${c.effect}`),
  ];
  return { message: lines.join('\n'), choices: [first, second] };
};
