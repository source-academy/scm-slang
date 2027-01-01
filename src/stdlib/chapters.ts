// The built-in names of each chapter, as SICP introduces them. A name that is
// not listed here is in every chapter.

/** Full Scheme: every name, with no chapter's limits. */
export const FULL_CHAPTER = Infinity;

const CHAPTER_2 = `
  for-each memq memv member assq assv assoc nil symbol->string
  cons xcons car cdr pair? not-pair?
  caar cadr cdar cddr caaar caadr cadar caddr cdaar cdadr cddar cdddr
  caaaar caaadr caadar caaddr cadaar cadadr caddar cadddr
  cdaaar cdaadr cdadar cdaddr cddaar cddadr cdddar cddddr
  null? list list* cons* make-list list-tabulate list-tail list-ref last
  last-pair first second third fourth fifth sixth seventh eighth ninth tenth
  list? proper-list? dotted-list? null-list? any filter map fold fold-left
  fold-right reduce reduce-left reduce-right list= list-copy length length+
  append concatenate reverse take take-right drop drop-right
  symbol? symbol=? string->symbol eq? eqv? equal? apply
  string->list list->string
`;

const CHAPTER_3 = `
  the-empty-stream stream-null? stream-car stream-cdr stream-map stream-filter
  stream-for-each stream-ref stream-append stream-head stream-tail
  set-car! set-cdr! list-set! circular-list circular-list?
  make-vector vector vector? vector-empty? vector-ref vector-length vector-set!
  vector-fill! list->vector
  make-promise promise? promise-forced? force
`;

const CHAPTER_4 = `eval user-initial-environment read`;

// Standard Scheme (R7RS), but SICP has its readers define it
const FULL_ONLY = `square`;

const firstChapter = new Map<string, number>(
  (
    [
      [2, CHAPTER_2],
      [3, CHAPTER_3],
      [4, CHAPTER_4],
      [FULL_CHAPTER, FULL_ONLY],
    ] as const
  ).flatMap(([chapter, names]) =>
    names
      .trim()
      .split(/\s+/)
      .map(name => [name, chapter] as const)
  )
);

export const limitedNames: readonly string[] = [...firstChapter.keys()];

export function isInChapter(name: string, chapter: number): boolean {
  return (firstChapter.get(name) ?? 1) <= chapter;
}
