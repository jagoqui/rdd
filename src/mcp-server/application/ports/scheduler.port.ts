// Runs the task once after the delay; the returned function cancels it.
export type Scheduler = (task: () => void, delayMs: number) => () => void;
