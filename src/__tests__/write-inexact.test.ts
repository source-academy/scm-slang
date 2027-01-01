import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 4 });
  return formatSchemeValue(result.value);
}

test.each([
  ["3.", "3."],
  ["3.0", "3."],
  ["(/ 6. 2)", "3."],
  ["-3.", "-3."],
  ["0.", "0."],
  ["-0.", "-0."],
  ["(- 0.)", "-0."],
  ["(/ 1 -0.)", "-inf.0"],
  ["2.5", "2.5"],
  ["1e21", "1e+21"],
  ["1e-7", "1e-7"],
  ["1.5+2.i", "1.5+2.i"],
  ["(list 1. 2.5 3)", "(1. 2.5 3)"],
  ["(number->string 3.)", '"3."'],
  ["3", "3"],
  ["(exact 3.)", "3"],
  ["(= 0. -0.)", "#t"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});

test.each(["3.", "-0.", "1e+21", "1.5+2.i"])(
  "what %s is written as reads back as inexact",
  async text => {
    expect(await run(`(exact? ${text})`)).toBe("#f");
    expect(await run(await run(text))).toBe(await run(text));
  }
);
