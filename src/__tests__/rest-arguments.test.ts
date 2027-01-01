import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 4 });
  return formatSchemeValue(result.value);
}

test.each([
  ["((lambda args args) 1 2 3)", "(1 2 3)"],
  ["((lambda args args))", "()"],
  ["(define (f a . r) (list a r)) (f 1 2 3)", "(1 (2 3))"],
  ["(define (f . r) (set! r (cons 0 r)) r) (f 1)", "(0 1)"],
  ["(define (vector->list v) 'mine) (define (f . r) r) (f 1 2)", "(1 2)"],
  ["(define (f vector->list . r) r) (f 0 1 2)", "(1 2)"],
  ["((lambda ($rest-to-list . r) r) 0 1 2)", "(1 2)"],
  ["(define (f . r) (define x 1) (cons x r)) (f 2)", "(1 2)"],
  ["(define (f . r) r) (apply f (list 1 2))", "(1 2)"],
  ["(map (lambda r r) (list 1 2))", "((1) (2))"],
  ["(define (f . r) r) ((compose car f) 1 2)", "1"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});
