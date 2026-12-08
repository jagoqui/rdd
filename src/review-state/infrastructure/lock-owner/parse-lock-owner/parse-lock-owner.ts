import type { LockOwner } from '#review-state/infrastructure/file-store-lock/file-store-lock.model.ts';

export const parseLockOwner = (text: string): LockOwner | undefined => {
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== 'object' || value === null || !('pid' in value && 'host' in value && 'token' in value)) {
      return undefined;
    }
    const { pid, host, token } = value;
    return typeof pid === 'number' && typeof host === 'string' && typeof token === 'string'
      ? { pid, host, token }
      : undefined;
  } catch {
    return undefined;
  }
};
