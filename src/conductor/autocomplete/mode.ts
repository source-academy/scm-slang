// @ts-ignore - type-only import of an ESM package from CommonJS
import type { SyntaxHighlightData } from "@sourceacademy/common-autocomplete";

/** The special forms of each chapter; Full Scheme has all of them. */
const FORMS: [number, string][] = [
  [1, "define lambda if cond else let and or import"],
  [2, "quote quasiquote unquote unquote-splicing"],
  [3, "set! begin delay cons-stream"],
  [4, "let* letrec"],
];

export const specialForms = (chapter: number): string[] =>
  FORMS.filter(([first]) => first <= chapter).flatMap(([, forms]) =>
    forms.split(" ")
  );

const NAME = "[^\\s()\\[\\];\"'`,|]+";

// What the lexer reads as a number: a real one, alone or with an imaginary part
const UNSIGNED = "(?:\\d+/\\d+|(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?)";
const INFNAN = "(?:inf|nan)\\.0";
const REAL = `(?:[+-]?${UNSIGNED}|[+-]${INFNAN})`;
const NUMBER = `${REAL}(?:[+-](?:${UNSIGNED}|${INFNAN})i|i)?(?![^\\s()\\[\\];])`;

export default function schemeMode(chapter: number): SyntaxHighlightData {
  const forms = new Set(specialForms(chapter));
  return {
    id: `ace/mode/scheme${Number.isFinite(chapter) ? chapter : "full"}`,
    highlightRules: {
      start: [
        // Only the mark: the datum that it comments out may go on over several lines
        { token: "comment", regex: "#;" },
        { token: "comment", regex: ";.*$" },
        { token: "comment", regex: "#\\|", next: "comment" },
        { token: "string", regex: '"', next: "string" },
        { token: "constant.language.boolean", regex: "#(?:true|false|t|f)\\b" },
        { token: "constant.numeric", regex: NUMBER },
        ...[...forms].map(form => ({
          token: "keyword",
          regex: `${form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![^\\s()\\[\\];])`,
        })),
        { token: "identifier", regex: NAME },
        { token: "paren.lparen", regex: "[(\\[]" },
        { token: "paren.rparen", regex: "[)\\]]" },
      ],
      comment: [
        { token: "comment", regex: "\\|#", next: "start" },
        { defaultToken: "comment" },
      ],
      string: [
        {
          token: "constant.language.escape",
          regex: "\\\\(?:x[0-9a-fA-F]+;|.)",
        },
        { token: "string", regex: '"', next: "start" },
        { defaultToken: "string" },
      ],
    },
    foldingRules: { hookFrom: "ace/mode/folding/cstyle", args: [] },
    lineCommentStart: ";",
    pairQuotesAfter: {},
    indents: { hookFrom: "ace/mode/scheme" },
    outdents: { hookFrom: "ace/mode/scheme" },
    autoOutdent: { hookFrom: "ace/mode/scheme" },
  };
}
