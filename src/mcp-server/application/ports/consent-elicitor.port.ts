import type { ConsentForm } from '#mcp-server/domain/consent-form/consent-form.model.ts';

// `unavailable`: the client cannot or did not answer the form, so the prompt falls back to the agent relay.
export type ConsentElicitation = 'granted' | 'declined' | 'unavailable';

export type ConsentElicitor = (form: ConsentForm) => Promise<ConsentElicitation>;
