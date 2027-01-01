import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

const run = async (code: string, chapter?: number) =>
  formatSchemeValue(
    ((await runInContext(code, undefined, { chapter })) as { value: unknown })
      .value
  );

describe.each([1, 4, undefined])("=> in cond, chapter %s", chapter => {
  test.each([
    ["(cond (3 => (lambda (x) (+ x 1))) (else 0))", "4"],
    ["(cond (#f => car) (else 0))", "0"],
    ["(cond (#f => car) (#t 1))", "1"],
    ["(cond (#f 1) (2 => -) (else 0))", "-2"],
    ["(cond (#f => car) (5 => (lambda (x) x)) (else 0))", "5"],
    ["(define x 7) (cond (1 => (lambda (v) (+ v x))))", "8"],
  ])("%s", async (code, expected) => {
    expect(await run(code, chapter)).toBe(expected);
  });
});

test("=> evaluates the test once", async () => {
  const code =
    "(define n 0) (cond ((begin (set! n (+ n 1)) n) => (lambda (v) (list v n))))";
  expect(await run(code)).toBe("(1 1)");
});
