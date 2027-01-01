import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 4 });
  return formatSchemeValue(result.value);
}

test.each([
  ["(define (f x) x) (f)", "f: expected 1 argument, but got 0"],
  ["(define (f x) x) (f 1 2)", "f: expected 1 argument, but got 2"],
  [
    "(define (set-up! a b) a) (set-up! 1)",
    "set-up!: expected 2 arguments, but got 1",
  ],
  ["(define f (lambda () 1)) (f 1)", "f: expected 0 arguments, but got 1"],
  ["((lambda (x) x))", "procedure: expected 1 argument, but got 0"],
  ["(define (f x . r) x) (f)", "f: expected at least 1 argument, but got 0"],
  ["(define (f x) x) (define g f) (g)", "f: expected 1 argument, but got 0"],
  ["(define (f x y) x) (map f (list 1))", "f: expected 2 arguments, but got 1"],
  [
    "(define (f x y) x) (apply f (list 1))",
    "f: expected 2 arguments, but got 1",
  ],
  ["(define (f x y) x) ((compose f) 1)", "f: expected 2 arguments, but got 1"],
  ["(let loop ((i 0)) (loop))", "expected 1 argument, but got 0"],
])("%s", async (code, message) => {
  await expect(run(code)).rejects.toThrow(message);
});

test.each([
  ["(define (f x . r) r) (f 1)", "()"],
  ["(define (f . r) r) (f)", "()"],
  ["((lambda r 1) 1 2 3)", "1"],
  ["(define (f x y) y) (f 1 2)", "2"],
])("%s", async (code, expected) => {
  await expect(run(code)).resolves.toBe(expected);
});
