import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

const run = async (code: string) =>
  formatSchemeValue(
    ((await runInContext(code, undefined, {})) as { value: unknown }).value
  );

describe("how numbers are shown", () => {
  test.each([
    ["(* 1000000000000 1000000000000)", "1000000000000000000000000"],
    ["(+ 9007199254740993 0)", "9007199254740993"],
    [
      "(define (fact n) (if (= n 0) 1 (* n (fact (- n 1))))) (fact 30)",
      "265252859812191058636308480000000",
    ],
    ["(/ 1 3)", "1/3"],
    ["(/ 6 3)", "2"],
    ["(+ 1.5 2)", "3.5"],
    ["(* 1+2i 2)", "2+4i"],
    ["(sqrt -4)", "0.+2.i"],
    ["(* 1-2i 1)", "1-2i"],
    ["(list (/ 1 2) 3)", "(1/2 3)"],
  ])("%s", async (code, expected) => {
    expect(await run(code)).toBe(expected);
  });
});
