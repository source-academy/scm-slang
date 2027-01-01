import type { CseContext } from "../cse-machine/context.js";
import { runInContext } from "../runner/schemeRunner.js";

const expectSchemeNumber = (result: any, expectedValue: number) => {
  expect(result).toBeDefined();
  expect(result.numberType).toBeDefined();
  expect(typeof result.coerce).toBe("function");
  expect(result.coerce()).toBe(expectedValue);
};

const expectSchemeBoolean = (result: any, expectedValue: boolean) => {
  expect(result).toBe(expectedValue);
};

describe("CSE Machine Special Forms", () => {
  let context: CseContext | undefined;

  beforeEach(() => {
    context = undefined;
  });

  const evaluate = async (code: string) => {
    const result = await runInContext(code, context, {});
    context = result.context as CseContext;
    if (result.status !== "finished") {
      throw new Error("Unexpected suspended evaluation in test");
    }
    return result.value;
  };

  test.each(["exp", "list"])(
    "a parameter named %s shadows the built-in",
    async name => {
      const value = await evaluate(`(define (f ${name}) ${name}) (f 1)`);
      expect(String(value)).toBe("1");
    }
  );

  test("eval takes user-initial-environment", async () => {
    const value = await evaluate(
      "(eval (cons '* (list 5 5)) user-initial-environment)"
    );
    expect(String(value)).toBe("25");
  });

  test("a procedure got by eval can be applied", async () => {
    const value = await evaluate(`
      (define (execute exp)
        (apply (eval (car exp) user-initial-environment) (cdr exp)))
      (execute (list '> 2 1))
    `);
    expect(value).toBe(true);
  });

  test("let binds variables and evaluates body", async () => {
    const result = await evaluate("(let ((x 1) (y 2)) (+ x y))");
    expectSchemeNumber(result, 3);
  });

  test("cond selects first matching clause", async () => {
    const result = await evaluate("(cond ((> 2 3) 1) ((< 2 3) 4) (else 9))");
    expectSchemeNumber(result, 4);
  });

  test("cond returns the value of a final test-only clause", async () => {
    expectSchemeNumber(await evaluate("(cond ((+ 1 1)))"), 2);
  });

  test("cond evaluates a matching test-only clause once", async () => {
    const result = await evaluate(`
      (define n 0)
      (cond (#f 99) ((begin (set! n (+ n 1)) n)))
    `);
    expectSchemeNumber(result, 1);
  });

  test("cond continues after a false test-only clause", async () => {
    expectSchemeNumber(await evaluate("(cond (#f) (else 3))"), 3);
  });

  test("quote preserves symbols", async () => {
    const result = await evaluate("(car '(a b))");
    expect(result).toBeDefined();
    expect(result.sym).toBe("a");
  });

  test("quasiquote with unquote evaluates embedded expression", async () => {
    const result = await evaluate("(begin (define x 5) (car (cdr `(1 ,x 3))))");
    expectSchemeNumber(result, 5);
  });

  test("and short-circuits to false", async () => {
    const result = await evaluate("(and #t #f 1)");
    expectSchemeBoolean(result, false);
  });

  test("or returns first truthy value", async () => {
    const result = await evaluate("(or #f 0 #f)");
    expectSchemeNumber(result, 0);
  });

  test("begin evaluates expressions in order and returns last", async () => {
    const result = await evaluate("(begin (define x 1) (define y 2) (+ x y))");
    expectSchemeNumber(result, 3);
  });

  test("set! mutates existing bindings", async () => {
    const result = await evaluate("(begin (define x 1) (set! x 4) x)");
    expectSchemeNumber(result, 4);
  });

  test("lambda application works", async () => {
    const result = await evaluate("((lambda (x) (+ x 1)) 4)");
    expectSchemeNumber(result, 5);
  });

  test("lambda closures retain state with set!", async () => {
    const result = await evaluate(
      `(begin
         (define (make-counter)
           (define n 0)
           (lambda () (begin (set! n (+ n 1)) n)))
         (define c (make-counter))
         (c)
         (c)
         (c))`
    );
    expectSchemeNumber(result, 3);
  });
});
