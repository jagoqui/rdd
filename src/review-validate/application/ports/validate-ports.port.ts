export interface ValidateModeProbe {
  readonly isEnabled: () => Promise<boolean>;
}

export interface ValidatePorts {
  readonly mode: ValidateModeProbe;
}
