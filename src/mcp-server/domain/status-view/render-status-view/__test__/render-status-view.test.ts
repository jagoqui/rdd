import { renderStatusView } from '#mcp-server/domain/status-view/render-status-view/render-status-view.ts';
import { EMPTY_VIEW_TEXT } from '#mcp-server/domain/status-view/status-view.constants.ts';

describe('renderStatusView', () => {
  it('shows an empty state when there is no status', () => {
    expect(renderStatusView(undefined)).toContain(EMPTY_VIEW_TEXT);
  });

  it('renders the phase, the reason, the description and the pending lenses with their labels', () => {
    const html = renderStatusView({
      phase: 'collect',
      reason: 'lens_result_required',
      description: 'Collect the risk lens.',
      horizon: 'partial',
      targetKind: 'current-changes',
      pending: [{ role: 'lens', lens: 'risk', order: 1 }, { role: 'refuter' }],
    });

    expect(html).toContain('Waiting for input');
    expect(html).toContain('<code>lens_result_required</code>');
    expect(html).toContain('Collect the risk lens.');
    expect(html).toContain('<span class="chip">partial</span>');
    expect(html).toContain('<span class="chip">current-changes</span>');
    expect(html).toContain('pending-risk');
    expect(html).toContain('<span class="order">#1</span>');
    expect(html).toContain('pending-refuter');
  });

  it('leaves out the parts that are absent', () => {
    const html = renderStatusView({ phase: 'stop', reason: 'review_disabled', description: '', pending: [] });

    expect(html).toContain('Stopped');
    expect(html).not.toContain('chip');
    expect(html).not.toContain('description');
    expect(html).not.toContain('Pending');
  });

  it('escapes every dynamic value and never builds a class from unknown text', () => {
    const html = renderStatusView({
      phase: 'refused',
      reason: '<img src=x onerror=alert(1)>',
      description: '"quoted" & \'single\'',
      targetKind: '<b>',
      pending: [{ role: 'x" onclick="1', lens: '<script>' }],
    });

    expect(html).not.toContain('<img');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('&quot;quoted&quot; &amp; &#39;single&#39;');
    expect(html).toContain('pending-other');
  });
});
