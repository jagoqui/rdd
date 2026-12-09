export interface HttpRequestFacts {
  readonly method: string | undefined;
  readonly path: string;
  readonly host: string | undefined;
  readonly origin: string | undefined;
  readonly authorization: string | undefined;
}

export interface HttpGuardPolicy {
  // Hostnames (no port) the server answers to; anything else is a DNS-rebinding attempt.
  readonly allowedHostnames: ReadonlySet<string>;
  // When set, every request must carry `Authorization: Bearer <token>`.
  readonly bearerToken: string | undefined;
}

export type HttpGuardVerdict =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly status: 401 | 403 | 404 | 405; readonly allow?: string };
