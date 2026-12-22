// Strategy map over a discriminated union: the handlers record must cover every variant, so a new variant fails to
// compile until it is handled (the guarantee a `switch` gave through its exhaustive return).
export const matchBy = <D extends string, T extends { readonly [P in D]: string }, R>(
  discriminant: D,
  value: T,
  handlers: { readonly [K in T[D]]: (member: Extract<T, { readonly [P in D]: K }>) => R },
): R => {
  // TypeScript cannot correlate the discriminant value with the handler it selects; the mapped type above proves it.
  // eslint-disable-next-line no-restricted-syntax -- sole sanctioned assertion: correlated-union dispatch
  const handler = handlers[value[discriminant] as T[D]] as (member: T) => R;
  return handler(value);
};

export const matchKind = <T extends { readonly kind: string }, R>(
  value: T,
  handlers: { readonly [K in T['kind']]: (member: Extract<T, { readonly kind: K }>) => R },
): R => matchBy('kind', value, handlers);
