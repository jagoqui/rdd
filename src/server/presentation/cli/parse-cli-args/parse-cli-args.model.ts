export interface HttpListen {
  readonly host: string;
  readonly port: number;
  // Extra hostnames (no port) the Host and Origin guard accepts beside the bind address.
  readonly allowedHosts?: ReadonlyArray<string>;
}

export type CliCommand =
  | { readonly kind: 'version' }
  | { readonly kind: 'help' }
  // `http` is absent for the default stdio transport.
  | {
      readonly kind: 'serve';
      readonly workspace: string | undefined;
      readonly http?: HttpListen;
      // Roots a review may target besides the workspace (`--allow-root`, repeatable); absent when none was given.
      readonly allowRoots?: ReadonlyArray<string>;
    }
  | { readonly kind: 'error'; readonly message: string };
