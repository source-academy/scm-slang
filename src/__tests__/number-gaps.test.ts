import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

const run = async (code: string) =>
  formatSchemeValue(
    ((await runInContext(code, undefined, {})) as { value: unknown }).value
  );

describe("numbers", () => {
  test.each([
    ["(atan 1 1)", String(Math.PI / 4)],
    ["(atan 1.0 -1.0)", String((3 * Math.PI) / 4)],
    ["(/ 1. 0.)", "+inf.0"],
    ["(/ -6 0.)", "-inf.0"],
    ["(/ 0. 0.)", "+nan.0"],
    ["(exact? (expt 2 100))", "#t"],
    ["(expt 2 100)", "1267650600228229401496703205376"],
    ["(expt 2 -3)", "1/8"],
    ["(expt 2/3 2)", "4/9"],
    ["(expt -2/3 -3)", "-27/8"],
    ["(expt 0 0)", "1"],
    ["(exact? (expt 2. 3))", "#f"],
    ["(integer? 6.)", "#t"],
    ["(integer? 6.5)", "#f"],
    ["(even? 6.)", "#t"],
    ["(list (quotient 7. 2) (remainder 6. 4) (modulo -7 2.))", "(3. 2. 1.)"],
    ["(exact? (remainder 6. 4))", "#f"],
    ["(exact? (remainder 6 4))", "#t"],
  ])("%s", async (code, expected) => {
    expect(await run(code)).toBe(expected);
  });

  test.each(["(/ 1 0)", "(expt 0 -1)", "(remainder 6. 0.)", "(even? 6.5)"])(
    "%s is an error",
    async code => {
      await expect(run(code)).rejects.toThrow();
    }
  );
});
