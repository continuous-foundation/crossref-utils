import type { Element } from 'xast';
import { isUrl } from 'myst-cli-utils';
import type { Institution } from './types.js';
import { e } from './utils.js';

const MAX_CROSSREF_INSTITUTIONS = 5;

export function institutionXml(parts: Institution): Element {
  const { name, ror, isni, acronym, places = [], department } = parts;
  const children: Element[] = [e('institution_name', name)];
  // These would be nicer with ROR/ISNI utils library
  if (ror) {
    const normalizedRor = isUrl(ror) ? ror : `https://ror.org/${ror}`;
    children.push(e('institution_id', { type: 'ror' }, normalizedRor));
  }
  if (isni) {
    const normalizedIsni = isUrl(isni) ? isni : `https://isni.org/isni/${isni}`;
    children.push(e('institution_id', { type: 'isni' }, normalizedIsni));
  }
  if (acronym) children.push(e('institution_acronym', acronym));
  places.forEach((place) => {
    if (place) children.push(e('institution_place', place));
  });
  if (department) children.push(e('institution_department', department));
  return e('institution', children);
}

export function createInstitutionsXml(institution?: Institution | Institution[]): Element[] {
  if (!institution) return [];
  const institutions = Array.isArray(institution) ? institution : [institution];
  return institutions.slice(0, MAX_CROSSREF_INSTITUTIONS).map(institutionXml);
}
