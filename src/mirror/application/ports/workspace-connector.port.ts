// Whether the gateway session has a connector that reaches the user's workspace (Q31). The wire protocol is
// gateway-owned (Q30); this is the shape RDD needs. A probe that cannot answer counts as no connector.
export interface WorkspaceConnector {
  readonly isActive: () => Promise<boolean>;
}
