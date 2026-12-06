export class TerminalConsumptionError extends Error {
  readonly code = 'terminal_consumption_invalid';

  constructor(message: string) {
    super(message);
    this.name = 'TerminalConsumptionError';
  }
}
