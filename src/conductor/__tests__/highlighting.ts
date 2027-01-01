import { stringIsSchemeNumber } from "../../stdlib/core-math";
import schemeMode from "../autocomplete/mode";

type Rule = { token: string; regex: string; next?: string };

// As Ace does for one line: the earliest match wins, and of two at one place the rule listed first
function highlight(line: string, chapter = 4): [string, string][] {
  const states = schemeMode(chapter).highlightRules as Record<string, Rule[]>;
  const tokens: [string, string][] = [];
  let state = "start";
  let at = 0;
  while (at < line.length) {
    let best: { start: number; text: string; rule: Rule } | undefined;
    for (const rule of states[state].filter(r => r.regex)) {
      const pattern = new RegExp(rule.regex, "g");
      pattern.lastIndex = at;
      const match = pattern.exec(line);
      if (match && (!best || match.index < best.start)) {
        best = { start: match.index, text: match[0], rule };
      }
    }
    if (!best) break;
    tokens.push([best.rule.token, best.text]);
    at = best.start + best.text.length;
    state = best.rule.next ?? state;
  }
  return tokens;
}

test.each([
  "42",
  "-42",
  "+7",
  "3/4",
  "1.5",
  "3.",
  ".5",
  "1e3",
  "1.5e-7",
  "+inf.0",
  "-inf.0",
  "+nan.0",
  "1+2i",
  "1.5-2.i",
  "+2i",
  "0.+inf.0i",
])("%s is a number to the highlighter as to the lexer", text => {
  expect(stringIsSchemeNumber(text)).toBe(true);
  expect(highlight(text)).toEqual([["constant.numeric", text]]);
});

test.each(["+", "-", "...", "1+", "i", "inf.0", "a1", "1a"])(
  "%s is a name",
  text => {
    expect(highlight(text)).toEqual([["identifier", text]]);
  }
);

test("a datum comment does not comment out the rest of its line", () => {
  expect(highlight("#;x 1")).toEqual([
    ["comment", "#;"],
    ["identifier", "x"],
    ["constant.numeric", "1"],
  ]);
});

test.each(["import", "unquote-splicing", "define"])("%s is a keyword", form => {
  expect(highlight(form)).toEqual([["keyword", form]]);
});
