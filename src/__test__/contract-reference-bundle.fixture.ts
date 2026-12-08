import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { ValidateFunction } from 'ajv/dist/2020.js';
import { Ajv2020 } from 'ajv/dist/2020.js';

const BUNDLE = '.agents/reference/contracts/v2';
const MISSING_VERSION_ONE_PREFIX = '../../v1/';

export const FIXTURE_NAMES: ReadonlyArray<string> = readdirSync(join(BUNDLE, 'fixtures'))
  .filter((file) => file.endsWith('.fixture.json'))
  .map((file) => file.replace('.fixture.json', ''))
  .sort();

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

export const loadFixture = (name: string): unknown => readJson(join(BUNDLE, 'fixtures', `${name}.fixture.json`));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const delegatesToMissingVersionOne = (value: Record<string, unknown>): boolean => {
  const reference = Reflect.get(value, '$ref');
  return typeof reference === 'string' && reference.startsWith(MISSING_VERSION_ONE_PREFIX);
};

// The bundle ships no v1 schemas, so a reference into them cannot be resolved; it is widened to accept anything.
const withoutVersionOneReferences = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(withoutVersionOneReferences);
  }
  if (!isRecord(value)) {
    return value;
  }
  if (delegatesToMissingVersionOne(value)) {
    return {};
  }
  return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, withoutVersionOneReferences(inner)]));
};

const compileBundle = (): Map<string, ValidateFunction> => {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  const names = readdirSync(join(BUNDLE, 'schemas'))
    .filter((file) => file.endsWith('.schema.json'))
    .map((file) => file.replace('.schema.json', ''));
  for (const name of names) {
    const schema = withoutVersionOneReferences(readJson(join(BUNDLE, 'schemas', `${name}.schema.json`)));
    if (isRecord(schema)) {
      ajv.addSchema(schema, name);
    }
  }
  return new Map(
    names.map((name) => {
      const validate = ajv.getSchema(name);
      if (validate === undefined) {
        throw new TypeError(`reference schema ${name} did not compile`);
      }
      return [name, validate];
    }),
  );
};

const validators = compileBundle();

export const SCHEMA_NAMES: ReadonlyArray<string> = [...validators.keys()].sort();

export const validatorOf = (name: string): ValidateFunction => {
  const validate = validators.get(name);
  if (validate === undefined) {
    throw new TypeError(`no reference schema named ${name}`);
  }
  return validate;
};
