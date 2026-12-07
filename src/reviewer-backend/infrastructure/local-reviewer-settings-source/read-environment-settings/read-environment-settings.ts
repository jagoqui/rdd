import type { ReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';
import type { ReviewerEnvironment } from '#reviewer-backend/infrastructure/env-reviewer-credentials/env-reviewer-credentials.model.ts';
import {
  BASE_URL_VARIABLE,
  MODEL_VARIABLE,
  REASONING_EFFORT_VARIABLE,
} from '#reviewer-backend/infrastructure/local-reviewer-settings-source/read-environment-settings/read-environment-settings.constants.ts';

const readText = (env: ReviewerEnvironment, name: string): string | undefined => {
  const value = env[name]?.trim();
  return value === undefined || value === '' ? undefined : value;
};

export const readEnvironmentSettings = (env: ReviewerEnvironment): ReviewerSettings => {
  const baseUrl = readText(env, BASE_URL_VARIABLE);
  const model = readText(env, MODEL_VARIABLE);
  const reasoningEffort = readText(env, REASONING_EFFORT_VARIABLE);
  return {
    ...(baseUrl === undefined ? {} : { baseUrl }),
    models: {
      ...(model === undefined
        ? {}
        : { default: { model, ...(reasoningEffort === undefined ? {} : { reasoningEffort }) } }),
      roles: {},
    },
  };
};
