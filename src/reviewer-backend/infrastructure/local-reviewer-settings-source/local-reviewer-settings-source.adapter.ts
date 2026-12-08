import { join } from 'node:path';

import type {
  ReviewerSettingsReading,
  ReviewerSettingsSource,
} from '#reviewer-backend/application/ports/reviewer-settings-source.port.ts';
import { parseReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-settings/parse-reviewer-settings.ts';
import { parseWorkspaceReviewerModels } from '#reviewer-backend/domain/reviewer-settings/parse-workspace-reviewer-models/parse-workspace-reviewer-models.ts';
import type {
  ReviewerModels,
  ReviewerSettings,
} from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';
import {
  MAX_SETTINGS_BYTES,
  REVIEWER_SETTINGS_DIR,
  REVIEWER_SETTINGS_FILE,
  WORKSPACE_MODELS_KEY,
  WORKSPACE_REVIEWER_KEY,
} from '#reviewer-backend/infrastructure/local-reviewer-settings-source/local-reviewer-settings-source.constants.ts';
import type { LocalReviewerSettingsSourceOptions } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/local-reviewer-settings-source.model.ts';
import { readEnvironmentSettings } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/read-environment-settings/read-environment-settings.ts';
import { readJsonFile } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/read-json-file/read-json-file.ts';

const EMPTY_SETTINGS: ReviewerSettings = { models: { roles: {} } };
const EMPTY_MODELS: ReviewerModels = { roles: {} };

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readWorkspaceModels = async ({
  fs,
  workspaceSettingsPath,
}: LocalReviewerSettingsSourceOptions): Promise<ReviewerModels> => {
  const reading = await readJsonFile(fs, workspaceSettingsPath, MAX_SETTINGS_BYTES);
  if (reading.kind !== 'valid' || !isObject(reading.value)) {
    return EMPTY_MODELS;
  }
  const section = reading.value[WORKSPACE_REVIEWER_KEY];
  return isObject(section) ? parseWorkspaceReviewerModels(section[WORKSPACE_MODELS_KEY]) : EMPTY_MODELS;
};

const readGlobalSettings = async ({
  fs,
  homeDir,
}: LocalReviewerSettingsSourceOptions): Promise<ReviewerSettings | undefined> => {
  const path = join(homeDir, REVIEWER_SETTINGS_DIR, REVIEWER_SETTINGS_FILE);
  const reading = await readJsonFile(fs, path, MAX_SETTINGS_BYTES);
  if (reading.kind === 'absent') {
    return EMPTY_SETTINGS;
  }
  const parsed = reading.kind === 'valid' ? parseReviewerSettings(reading.value) : undefined;
  return parsed?.kind === 'valid' ? parsed.settings : undefined;
};

export const createLocalReviewerSettingsSource = (
  options: LocalReviewerSettingsSourceOptions,
): ReviewerSettingsSource => ({
  read: async (): Promise<ReviewerSettingsReading> => {
    const global = await readGlobalSettings(options);
    if (global === undefined) {
      return { kind: 'invalid' };
    }
    return {
      kind: 'valid',
      layers: {
        global,
        workspaceModels: await readWorkspaceModels(options),
        environment: readEnvironmentSettings(options.env),
      },
    };
  },
});
