import { runInContext } from "../runner/schemeRunner";

describe("error", () => {
  test.each([
    ['(error "bad" 1 2)', "bad 1 2"],
    [
      '(error "Unknown expression type" (quote foo))',
      "Unknown expression type foo",
    ],
    ['(error "no key" "a" (list 1 2))', 'no key "a" (1 2)'],
    ["(error (quote oops))", "oops"],
  ])("%s", async (code, message) => {
    await expect(runInContext(code, undefined, {})).rejects.toThrow(
      new Error(message)
    );
  });
});

test.each([
  ["(error (circular-list 1 2))", "#0=(1 2 . #0#)"],
  ["(define x (list 1)) (set-car! x x) (error x)", "#0=(#0#)"],
  ["(define x (list 1)) (error (cons x x))", "((1) 1)"],
  ["(define v (make-vector 1 0)) (vector-set! v 0 v) (error v)", "#0=#(#0#)"],
  ["(error 1+2i 100000000000000000000)", "1+2i 100000000000000000000"],
])("%s shows %s", async (code, message) => {
  await expect(runInContext(code, undefined)).rejects.toThrow(message);
});
