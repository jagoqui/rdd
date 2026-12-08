import type { ConsentCatalog } from '#consent/domain/consent-envelope/consent-catalog/consent-catalog.model.ts';

export const CONSENT_CATALOG_ES: ConsentCatalog = {
  headline: 'RDD puede revisar este cambio antes de que lo des por terminado.',
  value: 'La revisión lleva un poco más de tiempo y hace que el resultado sea considerablemente más seguro.',
  reasons: {
    security: 'La revisión puede ayudar a identificar posibles problemas de seguridad.',
    execution: 'La revisión puede ayudar a detectar problemas de ejecución en estos cambios.',
    behavior: 'La revisión puede ayudar a detectar regresiones en estos cambios.',
  },
  granted: {
    label: 'Revisar este cambio',
    effect:
      'Revisa solo este cambio; los cambios posteriores de riesgo medio o alto vuelven a pedir confirmación y la entrega requiere otra aprobación.',
  },
  declined: {
    label: 'Omitir esta vez',
    effect: 'Omite solo este cambio; no crea un registro de revisión y las revisiones futuras siguen activas.',
  },
  offPathNote: "Para desactivar las revisiones de forma permanente, ejecuta '{command}'.",
  evidence: {
    mediumNotice: 'este cambio no es documentación puramente pasiva, por lo que recibe una revisión consolidada.',
    inPath: 'en',
    emptyFile: 'un archivo vacío cuyo tipo no puede determinarse por su contenido',
    unknownSignal: 'un área sensible',
    codeSubjects: {
      service_token: 'credenciales de servicio',
      shell_source: 'scripts de shell',
      process_boundary: 'código que inicia otros procesos',
      process_scan_limit: 'código que inicia otros procesos',
      dangerous_sink: 'un patrón de código peligroso',
      agent_escalation: 'el agente que hizo este cambio lo marcó como de alto riesgo',
      executable_mode: 'un cambio de permiso ejecutable',
      executable_change: 'un cambio ejecutable',
      configuration_change: 'un cambio de configuración',
      non_executable_only: 'un cambio solo en archivos no ejecutables',
      unassessable: 'un cambio que no pudo evaluarse',
    },
    signalSubjects: {
      auth: 'autenticación',
      security: 'seguridad',
      payments: 'pagos',
      permissions: 'permisos',
      shell_process: 'ejecución de shell o de procesos',
      dangerous_sink: 'un patrón de código peligroso',
      agent_escalation: 'una escalación del agente que hizo este cambio',
    },
  },
};
