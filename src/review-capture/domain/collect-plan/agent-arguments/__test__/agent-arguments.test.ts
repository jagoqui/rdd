import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { agentArguments } from '#review-capture/domain/collect-plan/agent-arguments/agent-arguments.ts';

describe('agentArguments', () => {
  it('names the agent that started the review', () => {
    expect(agentArguments(createCaptureRecord({ agent: 'claude-code' }))).toEqual([
      { name: 'agent', value: 'claude-code' },
    ]);
  });

  it('adds nothing when the review has no agent', () => {
    expect(agentArguments(createCaptureRecord())).toEqual([]);
  });
});
