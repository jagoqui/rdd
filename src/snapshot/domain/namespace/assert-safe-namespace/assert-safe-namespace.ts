const SAFE_NAMESPACE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export const assertSafeNamespace = (namespace: string): void => {
  if (!SAFE_NAMESPACE.test(namespace)) {
    throw new Error(
      `invalid namespace ${JSON.stringify(namespace)}: one path segment of letters, digits, '.', '_' or '-'`,
    );
  }
};
