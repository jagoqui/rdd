import type { CloneHead, CloneReading } from '#mode/domain/clone-override/clone-override.model.ts';

export const cloneSettingOf = (head: CloneHead): CloneReading => {
  if (head.kind === 'corrupt') {
    return { clone: 'invalid' };
  }
  if (head.kind !== 'record') {
    return { clone: 'unset' };
  }
  return { clone: head.record.mode === 'off' ? 'off' : 'unset', revision: head.record.revision };
};
