import type {
  AttributeRule,
  AttributeSource,
  Attributes,
} from '#snapshot/domain/git-attributes/git-attributes.model.ts';

const applyRule = (attributes: Attributes, rule: AttributeRule, subject: string): void => {
  if (!rule.matcher.test(subject)) {
    return;
  }
  for (const [name, state] of rule.assignments) {
    if (state === undefined) {
      attributes.delete(name);
    } else {
      attributes.set(name, state);
    }
  }
};

// gitattributes(5) precedence: sources go from lowest to highest priority and later lines win.
export const resolveAttributes = (logicalPath: string, sources: ReadonlyArray<AttributeSource>): Attributes => {
  const attributes: Attributes = new Map();
  const basename = logicalPath.slice(logicalPath.lastIndexOf('/') + 1);
  for (const source of sources) {
    const relative = source.base === '' ? logicalPath : logicalPath.slice(source.base.length + 1);
    for (const rule of source.rules) {
      applyRule(attributes, rule, rule.basenameOnly ? basename : relative);
    }
  }
  return attributes;
};
