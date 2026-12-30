import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

const run = async (code: string) =>
  formatSchemeValue(
    ((await runInContext(code, undefined, {})) as { value: unknown }).value
  );

const count = "(define (count i n) (if (< i n) (count (+ i 1) n) i))";
const sum = "(define (sum n) (if (= n 0) 0 (+ n (sum (- n 1)))))";

describe("recursion", () => {
  test.each([
    [`${count} (count 0 200000)`, "200000"],
    [`${sum} (sum 50000)`, "1250025000"],
    [
      "(define (ev? n) (if (= n 0) #t (od? (- n 1)))) (define (od? n) (if (= n 0) #f (ev? (- n 1)))) (ev? 100001)",
      "#f",
    ],
    [
      "(define (f n) (cond ((= n 0) 0) (else (and #t (or #f (f (- n 1))))))) (f 100000)",
      "0",
    ],
    [
      `(define (g n) (define m (- n 1)) (begin (if (< n 1) n (g m)))) (g 100000)`,
      "0",
    ],
    ["(define (h n) (let ((m (- n 1))) (if (< n 1) n (h m)))) (h 100000)", "0"],
    ["(define x 1) (define (f x) (define y x) y) (+ (f 2) x)", "3"],
    ["(define (f x) (* x x)) (map f (list 1 2 3))", "(1 4 9)"],
    ["(define (f a . r) r) (f 1 2 3)", "(2 3)"],
  ])("%s", async (code, expected) => {
    expect(await run(code)).toBe(expected);
  });

  test("a recursion without end is stopped", async () => {
    await expect(run("(define (f) (+ 1 (f))) (f)")).rejects.toThrow(
      "Maximum recursion depth exceeded"
    );
  });

  test("an error leaves the next chunk in the global scope", async () => {
    const first = (await runInContext("(define x 1)", undefined, {})) as {
      context: any;
    };
    await expect(
      runInContext("(define (f x) (car x)) (f 5)", first.context, {})
    ).rejects.toThrow();
    const after = (await runInContext("x", first.context, {})) as {
      value: unknown;
    };
    expect(formatSchemeValue(after.value)).toBe("1");
  });
});
