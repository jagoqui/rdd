import { schemaNameOfUri, schemaResourceUri } from '#mcp-server/domain/resource-uri/resource-uri.ts';

describe('schema resource uris', () => {
  it.each(['rdd.review-status/v1', 'https://rdd.local/schema/review/reviewer/v1'])(
    'round-trips the name %s through one uri segment',
    (name) => {
      const uri = schemaResourceUri(name);

      expect(uri.slice('rdd://schemas/'.length)).not.toContain('/');
      expect(schemaNameOfUri(uri)).toBe(name);
    },
  );

  it.each(['rdd://contract/orchestrator', 'rdd://schemas/', 'rdd://schemas/%E0%A4%A', 'file:///etc/passwd'])(
    'names no schema for %s',
    (uri) => {
      expect(schemaNameOfUri(uri)).toBeUndefined();
    },
  );
});
