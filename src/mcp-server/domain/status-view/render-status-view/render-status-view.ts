import { EMPTY_VIEW_TEXT, KNOWN_PENDING, PHASE_LABELS } from '#mcp-server/domain/status-view/status-view.constants.ts';
import type { PendingInputView, StatusView } from '#mcp-server/domain/status-view/status-view.model.ts';

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const kindOf = (input: PendingInputView): string => {
  const name = input.lens ?? input.role;
  return KNOWN_PENDING.find((known) => known === name) ?? 'other';
};

const pendingItem = (input: PendingInputView): string => {
  const name = escapeHtml(input.lens ?? input.role);
  const order = input.order === undefined ? '' : ` <span class="order">#${String(input.order)}</span>`;
  return `<li class="pending pending-${kindOf(input)}"><span class="swatch" aria-hidden="true"></span>${name}${order}</li>`;
};

// Every dynamic value is escaped here, so the string is safe to assign to an element of the view.
export const renderStatusView = (view: StatusView | undefined): string => {
  if (view === undefined) {
    return `<p class="empty">${EMPTY_VIEW_TEXT}</p>`;
  }
  const horizon = view.horizon === undefined ? '' : `<span class="chip">${view.horizon}</span>`;
  const target = view.targetKind === undefined ? '' : `<span class="chip">${escapeHtml(view.targetKind)}</span>`;
  const description = view.description === '' ? '' : `<p class="description">${escapeHtml(view.description)}</p>`;
  const pending =
    view.pending.length === 0
      ? ''
      : `<h2>Pending</h2><ul class="pending-list">${view.pending.map((input) => pendingItem(input)).join('')}</ul>`;
  return [
    `<header class="phase phase-${view.phase}"><h1>${PHASE_LABELS[view.phase]}</h1>${horizon}${target}</header>`,
    `<p class="reason"><code>${escapeHtml(view.reason)}</code></p>`,
    description,
    pending,
  ].join('');
};
