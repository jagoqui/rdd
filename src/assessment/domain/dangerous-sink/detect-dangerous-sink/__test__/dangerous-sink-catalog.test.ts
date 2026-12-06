import { DANGEROUS_SINK_CATALOG } from '#assessment/domain/dangerous-sink/dangerous-sink.constants.ts';
import { detectDangerousSink } from '#assessment/domain/dangerous-sink/detect-dangerous-sink/detect-dangerous-sink.ts';
import { CREDENTIAL_AND_WEB_CASES } from './credential-and-web-cases.constants.ts';
import { EXECUTION_CASES } from './execution-cases.constants.ts';
import { TRANSPORT_AND_DESERIALIZATION_CASES } from './transport-and-deserialization-cases.constants.ts';

const CASES = [...TRANSPORT_AND_DESERIALIZATION_CASES, ...EXECUTION_CASES, ...CREDENTIAL_AND_WEB_CASES];

describe('dangerous sink catalog', () => {
  it('carries exactly the ten CWEs of the product', () => {
    const cwes = [...new Set(DANGEROUS_SINK_CATALOG.map((entry) => entry.cwe))].sort((a, b) => a - b);

    expect(cwes).toEqual([78, 94, 295, 327, 347, 352, 502, 611, 732, 942]);
  });

  it('has unique entry ids', () => {
    const ids = DANGEROUS_SINK_CATALOG.map((entry) => entry.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has one positive and negative case for each entry and nothing else', () => {
    expect(CASES.map((sinkCase) => sinkCase.id).sort()).toEqual(DANGEROUS_SINK_CATALOG.map((entry) => entry.id).sort());
  });

  it.each(CASES)('flags the added line of the  entry', ({ path, positive }) => {
    expect(detectDangerousSink(path, [positive])).toEqual({ code: 'dangerous_sink', signal: 'dangerous_sink', path });
  });

  it.each(CASES)('does not flag the safe near miss of the  entry', ({ path, negative }) => {
    expect(detectDangerousSink(path, [negative])).toBeUndefined();
  });
});
