import { hasErrorCode } from '#shared/infrastructure/has-error-code/has-error-code.ts';

export const isProcessAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return !hasErrorCode(error, ['ESRCH']);
  }
};
