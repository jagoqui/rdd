export class TunnelPathEscape extends Error {
  readonly code = 'tunnel_path_escape';

  constructor(path: string) {
    super(`path ${JSON.stringify(path)} is outside the state subtree the write-back channel is bound to`);
    this.name = 'TunnelPathEscape';
  }
}
