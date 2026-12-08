import type { ConsentCatalog } from '#consent/domain/consent-envelope/consent-catalog/consent-catalog.model.ts';

export const CONSENT_CATALOG_EN: ConsentCatalog = {
  headline: 'RDD can review this change before you call it done.',
  value: 'Reviewing takes a little longer and makes the result safer.',
  reasons: {
    security: 'Review can help identify potential security issues.',
    execution: 'Review can help detect execution issues in these changes.',
    behavior: 'Review can help detect regressions in these changes.',
  },
  granted: {
    label: 'Review this change',
    effect:
      'Reviews only this change; later medium- or high-risk changes ask again, and delivery needs separate approval.',
  },
  declined: {
    label: 'Skip this time',
    effect: 'Skips only this change; no review record is created, and future reviews stay enabled.',
  },
  offPathNote: "To turn reviews off for good, run '{command}'.",
  evidence: {
    mediumNotice: 'this change is not purely passive documentation, so it gets one consolidated review.',
    inPath: 'in',
    emptyFile: 'an empty file whose type cannot be determined from its content',
    unknownSignal: 'a sensitive area',
    codeSubjects: {
      service_token: 'service credentials',
      shell_source: 'shell scripting',
      process_boundary: 'code that starts other processes',
      process_scan_limit: 'code that starts other processes',
      dangerous_sink: 'a dangerous code pattern',
      agent_escalation: 'the agent that made this change flagged it as high risk',
      executable_mode: 'an executable permission change',
      executable_change: 'an executable change',
      configuration_change: 'a configuration change',
      non_executable_only: 'a change to non-executable files only',
      unassessable: 'a change that could not be assessed',
    },
    signalSubjects: {
      auth: 'authentication',
      security: 'security',
      payments: 'payments',
      permissions: 'permissions',
      shell_process: 'shell or process execution',
      dangerous_sink: 'a dangerous code pattern',
      agent_escalation: 'an escalation by the agent that made this change',
    },
  },
};
