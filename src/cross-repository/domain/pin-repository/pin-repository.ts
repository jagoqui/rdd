const REPOSITORY = 'repository';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasRepository = (args: ReadonlyArray<unknown>): boolean =>
  args.some((entry) => isRecord(entry) && entry['name'] === REPOSITORY);

const pinTransition = (record: Record<string, unknown>, name: string): Record<string, unknown> => {
  const { operation, command, arguments: args } = record;
  if (typeof operation !== 'string' || typeof command !== 'string' || !Array.isArray(args) || hasRepository(args)) {
    return record;
  }
  const token = `--${REPOSITORY}=${name}`;
  return { ...record, command: `${command} ${token}`, arguments: [...args, { name: REPOSITORY, value: name, token }] };
};

// The review of repository B continues from the tokens the provider issues, and the server holds nothing between calls:
// every transition in an answer produced for B carries `--repository <name>`, so the next call finds B again. A consent
// envelope also names B in its headline, so the human decides about B and not about the workspace that hosts the session.
// `consentSchema` is the schema id of the consent envelope, which the composition root knows and this module must not.
export const pinRepository = (
  value: unknown,
  name: string,
  { accepts, consentSchema }: { readonly accepts: (operation: string) => boolean; readonly consentSchema: string },
): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => pinRepository(item, name, { accepts, consentSchema }));
  }
  if (!isRecord(value)) {
    return value;
  }
  const walked = Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, pinRepository(item, name, { accepts, consentSchema })]),
  );
  const operation = walked['operation'];
  const pinned = typeof operation === 'string' && accepts(operation) ? pinTransition(walked, name) : walked;
  const headline = pinned['headline'];
  return pinned['schema'] === consentSchema && typeof headline === 'string'
    ? { ...pinned, headline: `${headline} (${name})` }
    : pinned;
};
