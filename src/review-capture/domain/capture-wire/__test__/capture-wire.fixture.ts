import { Ajv2020 } from 'ajv/dist/2020.js';

import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';

export const sha = (digit: string): string => `sha256:${digit.repeat(64)}`;

export const LINEAGE = 'review-example';

export const createWireRecord = (overrides: Partial<CaptureRecord> = {}): CaptureRecord =>
  createCaptureRecord({ lineage: LINEAGE, revision: sha('a'), phaseRevision: sha('b'), ...overrides });

export const compileSchema = (schema: object) => new Ajv2020({ strict: true, allErrors: true }).compile(schema);

export const expectValid = (validate: ReturnType<typeof compileSchema>, wire: unknown): void => {
  expect(validate(wire), JSON.stringify(validate.errors)).toBe(true);
};
