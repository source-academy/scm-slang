import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 2 });
  return formatSchemeValue(result.value);
}

test.each([
  ["(list-tabulate 4 (lambda (i) i))", "(0 1 2 3)"],
  ["(list-tabulate 3 (lambda (i) (* i i)))", "(0 1 4)"],
  ["(list-tabulate 0 (lambda (i) i))", "()"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});

test.each(["-1", "3/2", "2.5", "'a"])(
  "(list-tabulate %s f) is an error",
  async n => {
    await expect(run(`(list-tabulate ${n} (lambda (i) i))`)).rejects.toThrow();
  }
);
