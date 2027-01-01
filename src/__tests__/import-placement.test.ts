import { runInContext } from "../runner/schemeRunner";
import { schemeParse } from "../transpiler";

const IMPORT = '(import "rune" (heart))';

const parses = (code: string, chapter: number) => () =>
  schemeParse(code, chapter);

describe.each([1, 2, 3, 4])("imports in §%i", chapter => {
  test("come first", () => {
    const code = `; a comment\n${IMPORT} #;(define x 1) (import "sound" (play))\nheart`;
    expect(parses(code, chapter)).not.toThrow();
  });

  test("cannot follow another form", () => {
    expect(parses(`(define x 1) ${IMPORT}`, chapter)).toThrow(
      "An import must come before the other forms"
    );
  });
});

test("Full Scheme accepts an import after other forms", () => {
  expect(parses(`(define x 1) ${IMPORT}`, Infinity)).not.toThrow();
});

test.each([
  `(define (f) ${IMPORT} 1)`,
  `(lambda () ${IMPORT} 1)`,
  `(begin ${IMPORT})`,
  `(if #t ${IMPORT})`,
  `(list ${IMPORT})`,
])("%s is rejected in every chapter", code => {
  for (const chapter of [3, 4, Infinity]) {
    expect(parses(code, chapter)).toThrow(
      "An import must be at the top level of a program"
    );
  }
});

test("a quoted import is data", () => {
  expect(parses(`(define x '${IMPORT})`, 4)).not.toThrow();
  expect(parses(`(define x '${IMPORT})`, Infinity)).not.toThrow();
});

test("the runner keeps the rule of the chapter it is given", async () => {
  const code = `(define x 1) ${IMPORT}`;
  // Without modules the import fails later, once the program has been accepted
  await expect(runInContext(code, undefined)).rejects.not.toThrow(
    "An import must"
  );
  await expect(runInContext(code, undefined, { chapter: 4 })).rejects.toThrow(
    "An import must come before the other forms"
  );
});
