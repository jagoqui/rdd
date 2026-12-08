import { dirname, join, relative, resolve, sep } from 'node:path';

const LAYER_DEPENDENCIES = new Map([
  ['domain', []],
  ['application', ['domain']],
  ['infrastructure', ['application', 'domain']],
  ['presentation', ['infrastructure', 'application', 'domain']],
]);
const SOURCE_ROOT = 'src';
const SHARED_CAPABILITY = 'shared';
const TESTING_CAPABILITY = 'testing';
const TEST_FOLDER = '__test__';
const DEFAULT_DOMAIN_EXTERNALS = ['node:crypto'];

const toPosix = (path) => path.split(sep).join('/');

const locate = (absolutePath, cwd) => {
  const relativePath = toPosix(relative(cwd, absolutePath));
  if (!relativePath.startsWith(`${SOURCE_ROOT}/`)) {
    return undefined;
  }
  const segments = relativePath.slice(SOURCE_ROOT.length + 1).split('/');
  const isModule = segments.length > 1;
  return {
    capability: isModule ? segments[0] : undefined,
    layer: LAYER_DEPENDENCIES.has(segments[1]) ? segments[1] : undefined,
    isTest: segments.includes(TEST_FOLDER),
  };
};

const resolveSource = (source, filename, cwd) => {
  if (source.startsWith('#')) {
    return join(cwd, SOURCE_ROOT, source.slice(1));
  }
  return source.startsWith('.') ? resolve(dirname(filename), source) : undefined;
};

const internalViolation = (current, target) => {
  if (target.capability === TESTING_CAPABILITY) {
    return { messageId: 'testingImport' };
  }
  if (target.capability !== current.capability && target.capability !== SHARED_CAPABILITY) {
    return { messageId: 'crossCapability', data: { from: current.capability, to: target.capability } };
  }
  if (target.layer === undefined) {
    return { messageId: 'unlayeredImport' };
  }
  const allowed = target.layer === current.layer || LAYER_DEPENDENCIES.get(current.layer).includes(target.layer);
  return allowed ? undefined : { messageId: 'layerViolation', data: { from: current.layer, to: target.layer } };
};

const findViolation = (source, current, context, domainExternals) => {
  const resolved = resolveSource(source, context.filename, context.cwd);
  if (resolved === undefined) {
    const isAllowedExternal = current.layer !== 'domain' || domainExternals.includes(source);
    return isAllowedExternal ? undefined : { messageId: 'domainExternalImport', data: { source } };
  }
  const target = locate(resolved, context.cwd);
  return target === undefined ? undefined : internalViolation(current, target);
};

const compositionRootViolation = (source, context) => {
  const resolved = resolveSource(source, context.filename, context.cwd);
  const target = resolved === undefined ? undefined : locate(resolved, context.cwd);
  return target?.capability === TESTING_CAPABILITY ? { messageId: 'testingImport' } : undefined;
};

const importVisitors = (context, violationFor) => {
  const check = (node) => {
    const violation = typeof node.source?.value === 'string' ? violationFor(node.source.value) : undefined;
    if (violation !== undefined) {
      context.report({ node, ...violation });
    }
  };
  return {
    ImportDeclaration: check,
    ExportNamedDeclaration: check,
    ExportAllDeclaration: check,
    ImportExpression: check,
  };
};

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce hexagonal layer direction and capability boundaries inside src/',
    },
    schema: [
      {
        type: 'object',
        properties: { domainExternals: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
    messages: {
      domainExternalImport: "The domain layer cannot import '{{source}}'. Inject the capability through a port.",
      layerViolation:
        'The {{from}} layer cannot import the {{to}} layer. Dependencies point inward: presentation -> infrastructure -> application -> domain.',
      crossCapability:
        "The '{{from}}' capability cannot import '{{to}}'. Cross capabilities only through #shared/... or a port.",
      testingImport:
        'Production code cannot import src/testing. Test doubles and fixtures are for __test__ files only.',
      unlayeredImport: 'Imports must target a layer folder (domain, application, infrastructure or presentation).',
      fileOutsideLayer:
        'Capability code must live in a layer folder: src/<capability>/<domain|application|infrastructure|presentation>/.',
    },
  },
  create: (context) => {
    const current = locate(context.filename, context.cwd);
    if (current !== undefined && current.capability === undefined && !current.isTest) {
      return importVisitors(context, (source) => compositionRootViolation(source, context));
    }
    const isChecked = current?.capability !== undefined && current.capability !== TESTING_CAPABILITY && !current.isTest;
    if (!isChecked) {
      return {};
    }
    if (current.layer === undefined) {
      return { Program: (node) => context.report({ node, messageId: 'fileOutsideLayer' }) };
    }
    const domainExternals = context.options[0]?.domainExternals ?? DEFAULT_DOMAIN_EXTERNALS;
    return importVisitors(context, (source) => findViolation(source, current, context, domainExternals));
  },
};
