import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

const run = async (code: string, chapter?: number) =>
  formatSchemeValue(
    ((await runInContext(code, undefined, { chapter })) as { value: unknown })
      .value
  );

describe("characters", () => {
  test.each([
    ["(list #\\a #\\space #\\newline)", "(#\\a #\\space #\\newline)"],
    ["(list #\\( #\\) #\\; #\\\\ #\\%)", "(#\\( #\\) #\\; #\\\\ #\\%)"],
    ["'(#\\a . #\\b)", "(#\\a . #\\b)"],
    ["(vector #\\x41 #\\x)", "#(#\\A #\\x)"],
    ["(char? #\\a)", "#t"],
    ['(char? "a")', "#f"],
    ["(string? #\\a)", "#f"],
    ['(eq? (string-ref "ab" 0) #\\a)', "#t"],
    ['(string->list "ab")', "(#\\a #\\b)"],
    ["(list->string (list #\\a #\\b))", '"ab"'],
    ["(string #\\a #\\b)", '"ab"'],
    ["(make-string 3 #\\z)", '"zzz"'],
    ['(string-append "a" "b" "c")', '"abc"'],
    ['(string-map char-upcase "ab")', '"AB"'],
    ["(char<? #\\a #\\b #\\c)", "#t"],
    ["(char=? #\\a #\\b)", "#f"],
    ["(integer->char (+ 1 (char->integer #\\a)))", "#\\b"],
    ["(list (char-alphabetic? #\\a) (char-numeric? #\\a))", "(#t #f)"],
  ])("%s", async (code, expected) => {
    expect(await run(code)).toBe(expected);
  });

  test("eval takes a character", async () => {
    expect(await run("(eval '(list #\\a) user-initial-environment)")).toBe(
      "(#\\a)"
    );
  });

  test.each(["#\\nonsense", '(list->string (list "a"))', "(char=? 1 1)"])(
    "%s is an error",
    async code => {
      await expect(run(code)).rejects.toThrow();
    }
  );
});
