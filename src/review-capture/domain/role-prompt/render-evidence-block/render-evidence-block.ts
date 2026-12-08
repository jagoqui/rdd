import type { EvidenceSource } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { renderGeneratedSummary } from '#review-capture/domain/role-prompt/render-generated-summary/render-generated-summary.ts';
import { renderSection } from '#review-capture/domain/role-prompt/render-section/render-section.ts';
import {
  END_SUFFIX,
  GENERATED_MARKER,
  NAME_STATUS_MARKER,
  NUMSTAT_MARKER,
  PATCH_MARKER,
} from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

const renderGeneratedSection = ({ manifest }: EvidenceSource, path: string): string =>
  renderSection(
    `${GENERATED_MARKER} ${manifest.findIndex((entry) => entry.path === path)} ${path}`,
    `${GENERATED_MARKER}${END_SUFFIX}`,
    renderGeneratedSummary(
      path,
      manifest.find((entry) => entry.path === path),
    ),
  );

export const renderEvidenceBlock = (context: EvidenceSource): string =>
  [
    renderSection(NAME_STATUS_MARKER, `${NAME_STATUS_MARKER}${END_SUFFIX}`, context.nameStatus),
    renderSection(NUMSTAT_MARKER, `${NUMSTAT_MARKER}${END_SUFFIX}`, context.numstat),
    renderSection(PATCH_MARKER, `${PATCH_MARKER}${END_SUFFIX}`, context.patch),
    ...context.omittedPaths.map((path) => renderGeneratedSection(context, path)),
  ].join('\n');
