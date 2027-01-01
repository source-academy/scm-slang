import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

const ENV = "user-initial-environment";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 4 });
  return formatSchemeValue(result.value);
}

const evalQuoted = (code: string) => run(`(eval '${code} ${ENV})`);

test.each([
  ["1", "1"],
  ['"a"', '"a"'],
  ["#f", "#f"],
  ["(if #f 1 2)", "2"],
  ["((lambda (x . y) (list x y)) 1 2 3)", "(1 (2 3))"],
  ["((lambda () 7))", "7"],
  ["(let ((x 1) (y 2)) (+ x y))", "3"],
  ["(let* ((a 1) (b (+ a 1))) b)", "2"],
  ["(letrec ((f (lambda (n) (if (= n 0) 0 (f (- n 1)))))) (f 3))", "0"],
  ["(cond ((= 1 2) 3) (else 4))", "4"],
  ["(begin (define (f) 1) (f))", "1"],
  ["(and 1 2)", "2"],
  ["(or #f 2)", "2"],
  ["(force (delay (+ 1 2)))", "3"],
  ["(stream-car (stream-cdr (cons-stream 1 (cons-stream 2 nil))))", "2"],
  ["(car '(a b))", "a"],
  ["(car (cdr `(1 ,(+ 1 2))))", "3"],
  ["'(1 . 2)", "(1 . 2)"],
  ["'()", "()"],
])("eval of %s", async (code, expected) => {
  expect(await evalQuoted(code)).toBe(expected);
});

test("what eval defines is visible to the program", async () => {
  expect(await run(`(eval '(define (sq x) (* x x)) ${ENV}) (sq 5)`)).toBe("25");
});

test("eval sees and assigns the program's variables", async () => {
  const code = `(define y 1) (eval '(set! y (+ y 4)) ${ENV}) y`;
  expect(await run(code)).toBe("5");
});

test("eval takes a procedure as part of the expression", async () => {
  const code = `(define (double x) (* 2 x))
    (list (eval (list double 4) ${ENV}) (eval (list 'quote car) ${ENV}))`;
  expect(await run(code)).toMatch(/^\(8 /);
});

test("the empty list is its own value", async () => {
  expect(await run(`(eval nil ${ENV})`)).toBe("()");
});

test("built-ins can call eval and what it returns", async () => {
  const code = `(map (lambda (e) (eval e ${ENV})) (list '(+ 1 1) 3))`;
  expect(await run(code)).toBe("(2 3)");
  expect(await run(`(apply eval (list '(+ 1 2) ${ENV}))`)).toBe("3");
  expect(await run(`(map (eval '(lambda (x) (+ x 1)) ${ENV}) (list 1))`)).toBe(
    "(2)"
  );
});

test("a loop in eval takes no stack", async () => {
  const code = `(eval '(define (loop n) (if (= n 0) 0 (loop (- n 1)))) ${ENV})
    (eval '(loop 100000) ${ENV})`;
  expect(await run(code)).toBe("0");
});

test("a loop through eval takes no stack", async () => {
  const code = `(define (loop n)
      (if (= n 0) 0 (eval (list 'loop (- n 1)) ${ENV})))
    (loop 100000)`;
  expect(await run(code)).toBe("0");
});

test("a malformed expression is an error", async () => {
  await expect(evalQuoted("(if)")).rejects.toThrow();
});

test.each([
  [
    "(eval (list 'quote (list 'quasiquote (list 1 (list 'unquote 2)))) %)",
    "(quasiquote (1 (unquote 2)))",
  ],
  ["(eval (list 'null? nil) %)", "#t"],
])("eval of the data %s", async (code, expected) => {
  expect(await run(code.replaceAll("%", ENV))).toBe(expected);
});

test("a procedure that eval made can recurse deeply when it is called", async () => {
  const code = `(define loop
      (eval '(lambda (self n) (if (= n 0) 0 (self self (- n 1)))) ${ENV}))
    (loop loop 100000)`;
  expect(await run(code)).toBe("0");
});

test("quoted data is handed on as it is", async () => {
  const code = `(define x (list 1)) (set-cdr! x x)
    (eq? x (eval (list 'quote x) ${ENV}))`;
  expect(await run(code)).toBe("#t");
});

test.each([(code: string) => code, (code: string) => `(eval '${code} ${ENV})`])(
  "cond evaluates the test of a test-only clause once %#",
  async wrap => {
    const cond = "(cond ((begin (set! n (+ n 1)) n)) (else 0))";
    expect(await run(`(define n 0) (list ${wrap(cond)} n)`)).toBe("(1 1)");
  }
);

test("cond goes on after a false test-only clause", async () => {
  expect(await run("(cond (#f) ((= 1 2)) (else 3))")).toBe("3");
  expect(await run("(cond (#f) (7))")).toBe("7");
});
