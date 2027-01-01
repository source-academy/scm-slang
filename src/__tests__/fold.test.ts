import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 2 });
  return formatSchemeValue(result.value);
}

// The examples of SRFI 1 and of MIT Scheme
test.each([
  ["(fold cons (list) (list 1 2 3))", "(3 2 1)"],
  ["(fold cons* (list) (list 'a 'b 'c) (list 1 2 3))", "(c 3 b 2 a 1)"],
  ["(fold-right cons (list) (list 1 2 3))", "(1 2 3)"],
  ["(fold-left list (list) (list 1 2 3))", "(((() 1) 2) 3)"],
  ["(fold-right list (list) (list 1 2 3))", "(1 (2 (3 ())))"],
  ["(fold-left / 1 (list 1 2 3))", "1/6"],
  ["(fold-right / 1 (list 1 2 3))", "3/2"],
  ["(reduce - 0 (list 1 2 3))", "2"],
  ["(reduce list 0 (list 1 2 3))", "(3 (2 1))"],
  ["(reduce-left list 0 (list 1 2 3))", "((1 2) 3)"],
  ["(reduce-left - 0 (list 1 2 3))", "-4"],
  ["(reduce-right list 0 (list 1 2 3))", "(1 (2 3))"],
  ["(reduce-right - 0 (list 1 2 3))", "2"],
  ["(reduce + 0 (list))", "0"],
  ["(reduce-left + 0 (list))", "0"],
  ["(reduce-right + 0 (list))", "0"],
  ["(reduce - 0 (list 5))", "5"],
  ["(reduce-left - 0 (list 5))", "5"],
  ["(reduce-right - 0 (list 5))", "5"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});
