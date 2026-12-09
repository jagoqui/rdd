export class TunnelIntegrity extends Error {
  readonly code = 'tunnel_integrity';

  constructor(operation: string, path: string) {
    super(`content hash of ${operation} ${path} does not match the bytes the channel carried`);
    this.name = 'TunnelIntegrity';
  }
}
