import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

const run = async (code: string) =>
  formatSchemeValue(
    ((await runInContext(code, undefined, {})) as { value: unknown }).value
  );

describe("make-vector", () => {
  test.each([
    ["(vector-length (make-vector 3))", "3"],
    ["(make-vector 3 0)", "#(0 0 0)"],
    ["(make-vector 2)", "#(0 0)"],
    ["(make-vector 0)", "#()"],
  ])("%s", async (code, expected) => {
    expect(await run(code)).toBe(expected);
  });
});
