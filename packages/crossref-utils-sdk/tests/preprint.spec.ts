import { describe, test, expect } from 'vitest';
import type { Element } from 'xast';
import { toXml } from 'xast-util-to-xml';
import { preprintXml } from '../src/preprint.js';
import type { Preprint } from '../src/types.js';
import { e } from '../src/utils.js';

function childNames(el: Element) {
  return el.children.filter((c): c is Element => c.type === 'element').map((c) => c.name);
}

describe('preprintXml', () => {
  const basePreprint: Preprint = {
    title: 'Lava flows',
    date: { year: 2026, month: '01', day: '02' },
    doi_data: { doi: '10.1234/abc', resource: 'https://example.org/abc' },
    abstract: e('jats:abstract', [e('jats:p', 'Hot.')]),
    funding: [{ sources: [{ name: 'NSF', identifiers: [] }], awardNumbers: ['1'] }],
    license: 'https://creativecommons.org/licenses/by/4.0/',
  };

  test('emits institution after posted_date and before the abstract', () => {
    const el = preprintXml({
      ...basePreprint,
      contributors: e('contributors'),
      institution: { name: 'Volcano Lab' },
    });
    expect(childNames(el)).toEqual([
      'contributors',
      'titles',
      'posted_date',
      'institution',
      'jats:abstract',
      'fr:program',
      'ai:program',
      'doi_data',
    ]);
    expect(toXml(el)).toContain(
      '<institution><institution_name>Volcano Lab</institution_name></institution>',
    );
  });

  test('emits group_title first', () => {
    const el = preprintXml({
      ...basePreprint,
      contributors: e('contributors'),
      group_title: 'Geophysics',
    });
    expect(childNames(el)[0]).toBe('group_title');
    expect(toXml(el)).toContain('<posted_content><group_title>Geophysics</group_title>');
  });

  test('orders institution children', () => {
    const el = preprintXml({
      ...basePreprint,
      institution: {
        name: 'Volcano Lab',
        acronym: 'VL',
        places: ['La Palma'],
        ror: 'https://ror.org/00abc1234',
      },
    });
    expect(toXml(el)).toContain(
      '<institution>' +
        '<institution_name>Volcano Lab</institution_name>' +
        '<institution_id type="ror">https://ror.org/00abc1234</institution_id>' +
        '<institution_acronym>VL</institution_acronym>' +
        '<institution_place>La Palma</institution_place>' +
        '</institution>',
    );
  });

  test('prefixes a bare ROR ID with https://ror.org', () => {
    const el = preprintXml({
      ...basePreprint,
      institution: { name: 'Volcano Lab', ror: '02y72wh86' },
    });
    expect(toXml(el)).toContain(
      '<institution_id type="ror">https://ror.org/02y72wh86</institution_id>',
    );
  });

  test('keeps a full ROR URL as given', () => {
    const el = preprintXml({
      ...basePreprint,
      institution: { name: 'Volcano Lab', ror: 'https://ror.org/02y72wh86' },
    });
    expect(toXml(el)).toContain(
      '<institution_id type="ror">https://ror.org/02y72wh86</institution_id>',
    );
  });

  test('emits up to five institutions', () => {
    const el = preprintXml({
      ...basePreprint,
      institution: [1, 2, 3, 4, 5, 6].map((n) => ({ name: `Lab ${n}` })),
    });
    expect(childNames(el).filter((name) => name === 'institution')).toHaveLength(5);
    expect(toXml(el)).not.toContain('Lab 6');
  });

  test('escapes the name', () => {
    const el = preprintXml({ ...basePreprint, institution: { name: 'Smith & Jones <Lab>' } });
    expect(toXml(el)).toContain(
      '<institution_name>Smith &#x26; Jones &#x3C;Lab></institution_name>',
    );
  });

  test('omits both when absent', () => {
    expect(toXml(preprintXml(basePreprint))).toBe(
      '<posted_content>' +
        '<titles><title>Lava flows</title></titles>' +
        '<posted_date media_type="online"><month>01</month><day>02</day><year>2026</year></posted_date>' +
        '<jats:abstract><jats:p>Hot.</jats:p></jats:abstract>' +
        '<fr:program name="fundref"><fr:assertion name="fundgroup">' +
        '<fr:assertion name="funder_name">NSF</fr:assertion>' +
        '<fr:assertion name="award_number">1</fr:assertion>' +
        '</fr:assertion></fr:program>' +
        '<ai:program name="AccessIndicators"><ai:free_to_read></ai:free_to_read>' +
        '<ai:license_ref applies_to="vor">https://creativecommons.org/licenses/by/4.0/</ai:license_ref>' +
        '</ai:program>' +
        '<doi_data><doi>10.1234/abc</doi><resource content_version="vor">https://example.org/abc</resource></doi_data>' +
        '</posted_content>',
    );
  });
});
