import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

const run = async (code: string, chapter?: number) =>
  formatSchemeValue(
    ((await runInContext(code, undefined, { chapter })) as { value: unknown })
      .value
  );

describe("procedures of a program", () => {
  test.each([
    ["(define (sq x) (* x x)) (map sq (list 1 2 3))", "(1 4 9)"],
    ["(filter (lambda (x) (> x 1)) (list 1 2 3))", "(2 3)"],
    ["(reduce (lambda (a b) (+ a b)) 0 (list 1 2 3))", "6"],
    ["(define (f x) x) (apply f (list 1))", "1"],
    ["(define (f x) x) (procedure? f)", "#t"],
    ["(define (f x) x) f", "#<procedure>"],
    ["(force (delay (+ 1 1)))", "2"],
    ["(define (f . xs) xs) (map f (list 1 2))", "((1) (2))"],
  ])("%s", async (code, expected) => {
    expect(await run(code)).toBe(expected);
  });

  test.each([1, 2, 3, 4])(
    "§%i has if without an alternative",
    async chapter => {
      expect(await run("(if #f 1)", chapter)).toBe("undefined");
      expect(await run("(if #t 1)", chapter)).toBe("1");
    }
  );
});

test.each([
  "(map (lambda (x) x) xs)",
  "(filter (lambda (x) true) xs)",
  "(list-tabulate 100000 (lambda (i) i))",
])("%s builds a long list", async code => {
  const { value } = (await runInContext(
    `(define xs (list-tabulate 100000 (lambda (i) i))) (length ${code})`,
    undefined
  )) as any;
  expect(String(value)).toBe("100000");
});
