import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 1 });
  return formatSchemeValue(result.value);
}

test.each([
  ["(/ 6. 0)", "+inf.0"],
  ["(/ -6. 0)", "-inf.0"],
  ["(/ 0. 0)", "+nan.0"],
  ["(/ 6. 2 0)", "+inf.0"],
  ["(/ 6. 0.)", "+inf.0"],
  ["(/ 6 0.)", "+inf.0"],
  ["(/ 6. 4)", "1.5"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});

test.each(["(/ 6 0)", "(/ 1/2 0)", "(/ 0 0)", "(/ 0)"])(
  "%s is an error",
  async code => {
    await expect(run(code)).rejects.toThrow("Division by zero");
  }
);
