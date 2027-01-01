import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 3 });
  return formatSchemeValue(result.value);
}

test.each([
  ["(equal? (vector 1) (vector 1))", "#t"],
  ["(equal? (vector) (vector))", "#t"],
  [
    "(equal? (vector 1 (list 2 (vector 3))) (vector 1 (list 2 (vector 3))))",
    "#t",
  ],
  ["(equal? (vector 1) (vector 2))", "#f"],
  ["(equal? (vector 1) (vector 1 2))", "#f"],
  ["(equal? (cons 1 2) (vector 1 2))", "#f"],
  ["(equal? (vector 1 2) (cons 1 2))", "#f"],
  ['(equal? (list 1 \'a "b" #t) (list 1 \'a "b" #t))', "#t"],
  ["(equal? (list 1 2) (list 1 3))", "#f"],
  ["(equal? (circular-list 1) (circular-list 1))", "#t"],
  // The same infinite list, written with cycles of different lengths
  ["(equal? (circular-list 1 2) (circular-list 1 2 1 2))", "#t"],
  ["(equal? (circular-list 1 2) (circular-list 1 2 1))", "#f"],
  ["(equal? (circular-list 1) (list 1 1))", "#f"],
  [
    "(define v (vector 0 1)) (vector-set! v 0 v) (define w (vector 0 1)) (vector-set! w 0 w) (equal? v w)",
    "#t",
  ],
  [
    "(define v (vector 0 1)) (vector-set! v 0 v) (define w (vector 0 2)) (vector-set! w 0 w) (equal? v w)",
    "#f",
  ],
  [
    "(define x (list 1)) (set-car! x x) (define y (list 1)) (set-car! y y) (equal? x y)",
    "#t",
  ],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});

test("very long lists are compared", async () => {
  expect(
    await run(
      "(define (up n xs) (if (= n 0) xs (up (- n 1) (cons n xs)))) (equal? (up 100000 (list)) (up 100000 (list)))"
    )
  ).toBe("#t");
});
