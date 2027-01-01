import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 3 });
  return formatSchemeValue(result.value);
}

const THREE = "(define x (list 1 2 3))";

test.each([
  ["(circular-list 1 2)", "#0=(1 2 . #0#)"],
  ["(define x (list 1 2)) (set-car! x x) x", "#0=(#0# 2)"],
  ["(define v (vector 1)) (vector-set! v 0 v) v", "#0=#(#0#)"],
  [`${THREE} (set-cdr! (cddr x) (cdr x)) x`, "(1 . #0=(2 3 . #0#))"],
  [`${THREE} (set-cdr! (cddr x) x) (list x x)`, "(#0=(1 2 3 . #0#) #0#)"],
  [
    `(define a (list 1)) (define b (list 2)) (set-cdr! a a) (set-cdr! b b) (list a b)`,
    "(#0=(1 . #0#) #1=(2 . #1#))",
  ],
  [
    `(define v (make-vector 1 0)) (define p (list v)) (vector-set! v 0 p) p`,
    "#0=(#(#0#))",
  ],
  // Labels must not be used where there is no cycle
  [`${THREE} (list x x)`, "((1 2 3) (1 2 3))"],
  ["(cons 1 2)", "(1 . 2)"],
  ["(vector (list) (list 1))", "#(() (1))"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});

test("a long list is written", async () => {
  const written = await run(
    "(define (up n xs) (if (= n 0) xs (up (- n 1) (cons n xs)))) (up 100000 (list))"
  );
  expect(written.startsWith("(1 2 3 ")).toBe(true);
  expect(written.endsWith(" 100000)")).toBe(true);
});

test("display ends on a circular list", async () => {
  let shown = "";
  await runInContext("(display (circular-list 1))", undefined, {
    chapter: 3,
    output: text => (shown += text),
  });
  expect(shown).toBe("#0=(1 . #0#)");
});
