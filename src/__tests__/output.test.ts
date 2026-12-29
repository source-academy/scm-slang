import { runInContext } from "../runner/schemeRunner";
import { formatResultText } from "../utils/scheme-format";

const run = async (code: string) => {
  const printed: string[] = [];
  const result = (await runInContext(code, undefined, {
    output: text => printed.push(text),
  })) as { value: unknown };
  return { printed, result: formatResultText(result.value) };
};

describe("what a program shows", () => {
  test("display writes its argument, and has no value", async () => {
    expect(await run('(display "hello")')).toEqual({
      printed: ["hello"],
      result: undefined,
    });
  });

  test.each([
    ["(define x 1)", undefined],
    ["(+ 1 2)", "3"],
    ["(quote a)", "'a"],
    ['"a"', '"a"'],
    ["(list 1 2)", "(1 2)"],
    ["#t", "#t"],
  ])("%s has the value %s", async (code, expected) => {
    expect((await run(code)).result).toBe(expected);
  });
});
