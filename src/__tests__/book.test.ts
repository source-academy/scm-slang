import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

const run = async (code: string, chapter?: number) => {
  const printed: string[] = [];
  const { value } = (await runInContext(code, undefined, {
    chapter,
    output: text => printed.push(text),
  })) as { value: unknown };
  return { value: formatSchemeValue(value), printed };
};

const integers =
  "(define (from n) (cons-stream n (from (+ n 1)))) (define s (from 1))";

describe("what the book uses", () => {
  test.each([
    ["true", "#t", 1],
    ["false", "#f", 1],
    ["(< (random 3) 3)", "#t", 1],
    ["(number? (runtime))", "#t", 1],
    ["nil", "()", 2],
    ["(cond (false 1) (else 2 3))", "3", 1],
    ["(define x 1) (cond (false x) (else (set! x 2) x))", "2", 3],
    ["'else", "else", 2],
    ["(eq? (car ''a) 'quote)", "#t", 2],
    [
      "(list 'if 'define 'lambda 'cond 'let 'begin 'set!)",
      "(if define lambda cond let begin set!)",
      2,
    ],
    ["(memq (quote b) (list (quote a) (quote b) (quote c)))", "(b c)", 2],
    ["(memq 4 (list 1))", "#f", 2],
    ["(symbol->string (quote a))", '"a"', 2],
    [`${integers} (stream-car (stream-cdr s))`, "2", 3],
    [`${integers} (stream-ref (stream-map + s s) 2)`, "6", 3],
    [`${integers} (stream-ref (stream-filter even? s) 1)`, "4", 3],
    [
      `${integers} (stream-ref (stream-filter (lambda (x) (> x 100000)) s) 0)`,
      "100001",
      3,
    ],
    [
      "(stream-ref (stream-append (cons-stream 1 the-empty-stream) (cons-stream 2 the-empty-stream)) 1)",
      "2",
      3,
    ],
    ["(stream-null? the-empty-stream)", "#t", 3],
    ["(let* ((a 1) (b (+ a 1))) (define c b) (+ a c))", "3", 4],
    ["(let* () 1)", "1", 4],
    [
      "(letrec ((ev? (lambda (n) (if (= n 0) #t (od? (- n 1))))) (od? (lambda (n) (if (= n 0) #f (ev? (- n 1)))))) (ev? 10))",
      "#t",
      4,
    ],
  ])("%s is %s from §%i", async (code, expected, chapter) => {
    expect((await run(code, chapter)).value).toBe(expected);
    expect((await run(code)).value).toBe(expected);
    if (chapter > 1) {
      await expect(run(code, chapter - 1)).rejects.toThrow();
    }
  });

  test.each([
    ['(display "a") (display "b")', ["ab"]],
    ['(display "a") (newline) (display "b")', ["a", "b"]],
    ["(newline) (newline)", ["", ""]],
    ["(for-each display (list 1 2 3))", ["123"]],
    [
      `${integers} (stream-for-each display (cons-stream 1 (cons-stream 2 nil)))`,
      ["12"],
    ],
  ])("%s writes %j", async (code, printed) => {
    expect((await run(code)).printed).toEqual(printed);
  });

  test("what was written is sent even if the program then fails", async () => {
    const printed: string[] = [];
    await expect(
      runInContext('(display "a") (car 1)', undefined, {
        output: text => printed.push(text),
      })
    ).rejects.toThrow();
    expect(printed).toEqual(["a"]);
  });
});

test.each([
  ["(let* ((a 1) (b (+ a 1))) b)", "2"],
  ["(letrec ((f (lambda (n) (if (= n 0) 0 (f (- n 1)))))) (f 3))", "0"],
  ["(force (delay (+ 1 2)))", "3"],
  ["(stream-car (stream-cdr (cons-stream 1 (cons-stream 2 nil))))", "2"],
])("eval knows %s", async (code, expected) => {
  const program = `(eval (quote ${code}) user-initial-environment)`;
  expect((await run(program, 4)).value).toBe(expected);
});
