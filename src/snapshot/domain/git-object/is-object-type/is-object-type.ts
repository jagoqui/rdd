import type { ObjectType } from '#snapshot/domain/git-object/git-object.model.ts';

const OBJECT_TYPES: ReadonlySet<string | undefined> = new Set(['blob', 'tree', 'commit', 'tag']);

export const isObjectType = (value: string | undefined): value is ObjectType => OBJECT_TYPES.has(value);
