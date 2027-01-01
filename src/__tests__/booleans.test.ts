import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 2 });
  return formatSchemeValue(result.value);
}

test.each([
  ["#t", "#t"],
  ["#f", "#f"],
  ["#true", "#t"],
  ["#false", "#f"],
  ["(list #true #false)", "(#t #f)"],
  ["(if #false 1 2)", "2"],
  ["'(#true)", "(#t)"],
  ["(list #t;c\n #f)", "(#t #f)"],
  ["[list #true]", "(#t)"],
  ['(list #t"ok" #false"no")', '(#t "ok" #f "no")'],
  ["(list #t'a #f`b)", "(#t a #f b)"],
  ["`(,#t,#false)", "(#t #f)"],
  ["(list #t#|comment|# #false#;ignored #t)", "(#t #f #t)"],
  ["(list #t#f#true)", "(#t #f #t)"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});

test.each(["#tru", "#falsey", "#tx", "#t1"])("%s is an error", async code => {
  await expect(run(code)).rejects.toThrow(`Unknown syntax ${code}`);
});
