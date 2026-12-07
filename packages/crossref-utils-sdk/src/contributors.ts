import type { Element } from 'xast';
import type { Contributor, PageFrontmatter } from 'myst-frontmatter';
import { institutionXml } from './institution.js';
import { e } from './utils.js';
import type { ContributorOptions } from './types.js';

export function contributorXml(opts: ContributorOptions) {
  const { sequence, contributor_role, nameParsed, affiliations = [], orcid } = opts;
  const contribChildren: Element[] = [
    e('given_name', nameParsed.given),
    e('surname', nameParsed.family),
  ];
  if (affiliations.length) {
    contribChildren.push(
      e(
        'affiliations',
        affiliations.map((aff) =>
          institutionXml({
            name: aff.name || aff.institution,
            ror: aff.ror,
            isni: aff.isni,
            places: [aff.city, aff.state, aff.country],
            department: aff.department,
          }),
        ),
      ),
    );
  }
  if (orcid) {
    contribChildren.push(e('ORCID', `https://orcid.org/${orcid}`));
  }
  contribChildren.push(e('alt-name', [e('string-name', nameParsed.literal)]));
  return e('person_name', { sequence, contributor_role }, contribChildren);
}

function isFirstAuthor(index: number, authors: { equal_contributor?: boolean }[]): boolean {
  if (index === 0) return true;
  return !!authors[index]?.equal_contributor && isFirstAuthor(index - 1, authors);
}

export function contributorsXmlFromMystAuthors(
  myst: PageFrontmatter,
  opts?: { contributor_role?: ContributorOptions['contributor_role'] },
): Element | undefined {
  const authors =
    myst.authors?.map((a) => ({
      ...a,
      affiliations: a.affiliations?.map((aff) =>
        myst.affiliations?.find((test) => test.id === aff),
      ),
    })) ?? [];
  if (authors.length === 0) return;
  return e(
    'contributors',
    authors.map((author, index) =>
      contributorXml({
        ...(author as ContributorOptions),
        sequence: isFirstAuthor(index, authors) ? 'first' : 'additional',
        contributor_role: opts?.contributor_role ?? 'author',
      }),
    ),
  );
}

export function contributorsXmlFromMystEditors(
  myst: PageFrontmatter,
  opts?: { contributor_role?: ContributorOptions['contributor_role'] },
): Element | undefined {
  const contributor_role = opts?.contributor_role ?? 'editor';
  const editors =
    myst.editors
      ?.map((editor) => myst.contributors?.find(({ id }) => editor === id))
      .filter((editor): editor is Contributor => !!editor)
      .map((editor) => ({
        ...editor,
        affiliations: editor.affiliations?.map((aff) =>
          myst.affiliations?.find((test) => test.id === aff),
        ),
      })) ?? [];
  if (editors.length === 0) return;
  return e(
    'contributors',
    editors.map((editor, index) =>
      contributorXml({
        ...(editor as ContributorOptions),
        sequence: index === 0 ? 'first' : 'additional',
        contributor_role,
      }),
    ),
  );
}
