import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<any> {
  const result: any = await runInContext(code, undefined, { chapter: 4 });
  return result.value;
}

test.each([
  [String.raw`"a\nb"`, "a\nb"],
  [String.raw`"say \"hi\""`, 'say "hi"'],
  [String.raw`"a\\b"`, "a\\b"],
  [String.raw`"\\"`, "\\"],
  [String.raw`"\t\r\a\b\|"`, "\t\r\x07\b|"],
  [String.raw`"\x41;\x3bb;\x1F600;"`, "Aλ😀"],
  ['"one \\  \n   two"', "one two"],
  ['"one\\\r\ntwo"', "onetwo"],
  ['"one\ntwo"', "one\ntwo"],
])("%s", async (code, expected) => {
  expect(await run(code)).toBe(expected);
});

test.each([
  String.raw`"\q"`,
  String.raw`"\x41"`,
  String.raw`"\x110000;"`,
  String.raw`"abc\"`,
  '"abc\\',
])("%s is an error", async code => {
  await expect(run(code)).rejects.toThrow();
});

test("a written string reads back as itself", async () => {
  const code = String.raw`"q\" b\\ n\n t\t r\r x\x1;"`;
  const value = await run(code);
  expect(formatSchemeValue(value)).toBe(code);
  expect(await run(formatSchemeValue(value))).toBe(value);
});

test("display writes the characters themselves", async () => {
  let shown = "";
  await runInContext(String.raw`(display "a\"b\\c")`, undefined, {
    chapter: 4,
    output: text => (shown += text),
  });
  expect(shown).toBe('a"b\\c');
});

test("the lines after an escaped line break are counted", async () => {
  await expect(run('"a\\\n b"\n"\\q"')).rejects.toThrow("(3:");
});
