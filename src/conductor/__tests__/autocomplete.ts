import AutoCompletePlugin from "../autocomplete";
import { documentation } from "../autocomplete/docs";
import { declarationsAt } from "../autocomplete/names";
import { createGlobalEnvironment } from "../../cse-machine/environment";
import { FULL_CHAPTER } from "../../stdlib/chapters";
import { decode } from "../../index";

// conductor declares no CommonJS export, and runner-autocomplete requires it
jest.mock("@sourceacademy/conductor/conduit", () => ({ makeRpc: () => ({}) }), {
  virtual: true,
});

const channel = () => ({
  name: "fake",
  send: () => {},
  subscribe: () => {},
  unsubscribe: () => {},
  close: () => {},
});

const plugin = (chapter: number) =>
  new AutoCompletePlugin({} as any, [channel(), channel()], chapter);

/** Splits `code` at the `|` into the code, the 0-based line and the column. */
function at(marked: string) {
  const before = marked.slice(0, marked.indexOf("|")).split("\n");
  return {
    code:
      marked.slice(0, marked.indexOf("|")) +
      marked.slice(marked.indexOf("|") + 1),
    line: before.length - 1,
    character: before[before.length - 1].length,
  };
}

function complete(marked: string, chapter = 2): string[] {
  const { code, line, character } = at(marked);
  return plugin(chapter)
    .autocomplete(code, line + 1, character)
    .map(entry => entry.name);
}

function hover(marked: string, chapter = 2) {
  const { code, line, character } = at(marked);
  return plugin(chapter).hover(code, { line, character });
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

// Names that the implementation needs and a program does not use
const INTERNAL = [
  "$make-splice",
  "$resolve-splice",
  "$rest-to-list",
  "$splice-vector",
  "_Symbol",
  "make_number",
  "truthy",
  "undefined",
];

test("documents exactly the built-in names", () => {
  const env = createGlobalEnvironment(() => {}, FULL_CHAPTER);
  const builtins = new Set([...env.values.keys()].map(decode));
  INTERNAL.forEach(name => builtins.delete(name));
  expect([...documentation.keys()].sort()).toEqual([...builtins].sort());
});

describe("completion", () => {
  test("offers the library names of the chapter", () => {
    expect(complete("(list-r|")).toContain("list-ref");
    expect(complete("(stream-c|")).not.toContain("stream-car");
    expect(complete("(stream-c|", 3)).toContain("stream-car");
  });

  test("offers the special forms of the chapter", () => {
    expect(complete("(def|", 1)).toContain("define");
    expect(complete("(set|", 2)).not.toContain("set!");
    expect(complete("(set|", 3)).toContain("set!");
  });

  test("offers the names that are in scope, before the library", () => {
    const code = `(define (area radius) (let ((ratio 3)) (* ra|)))
(define (other rank) rank)`;
    const names = complete(code);
    expect(names.slice(0, 2)).toEqual(["ratio", "radius"]);
    expect(names).not.toContain("rank");
  });

  test("offers no name that is commented out or quoted", () => {
    expect(complete("#;(define zed 1) '(define zig 2) (z|")).not.toContain(
      "zed"
    );
    expect(complete("'(define zig 2) (zi|")).not.toContain("zig");
  });

  test("offers the bindings of let* that are before the cursor", () => {
    const names = complete("(let* ((za 1) (zb z|) (zc 3)) zb)");
    expect(names).toContain("za");
    expect(names).not.toContain("zb");
    expect(names).not.toContain("zc");
  });

  test("offers the names that are defined inside begin", () => {
    expect(complete("(begin (define zebra 1)) (zeb|", 3)).toContain("zebra");
  });

  test("offers nothing where nothing has been typed", () => {
    expect(complete("(car |")).toEqual([]);
  });
});

describe("hover", () => {
  test("documents a library name", () => {
    expect(hover("(define x\n  (c|ar xs))")).toEqual({
      range: {
        start: { line: 1, character: 3 },
        end: { line: 1, character: 6 },
      },
      docHTML: "<h4>(car pair)</h4><p>The first component of the pair.</p>",
    });
  });

  test.each([
    "#;(define car 1) (c|ar xs)",
    "'(define car 1) (c|ar xs)",
    "(quote (define car 1)) (c|ar xs)",
    "(let ((car (c|ar xs))) car)",
    "(let* ((x (c|ar xs)) (car 1)) x)",
    "`(a ,(c|ar xs))",
    "#;#;a b (c|ar xs)",
  ])("documents the library name in %s", code => {
    expect(hover(code)?.docHTML).toContain("(car pair)");
  });

  test("escapes the documentation", () => {
    expect(hover("(<|= 1 2)")?.docHTML).toContain("(&lt;= x y ...)");
  });

  test.each([
    "(define car 1) c|ar",
    "(define (f car) c|ar)",
    "(lambda (car) c|ar)",
    "(begin (define car 1)) (c|ar xs)",
    "(lambda () (begin (begin (define car 1))) (c|ar xs))",
    "(let ((car 1)) c|ar)",
    "car| xs",
    '"c|ar"',
    "; c|ar",
    "(stream-c|ar s)",
    "(fo|o)",
    "'c|ar",
    "'(c|ar xs)",
    "#;(c|ar xs)",
    "(let* ((car 1) (x (c|ar xs))) x)",
    "(letrec ((car (lambda () (c|ar)))) car)",
    "(let ((c|ar 1)) 2)",
  ])("shows nothing for %s", code => {
    expect(hover(code)).toBeNull();
  });
});

test("a string with an escaped quote does not hide what follows it", () => {
  expect(
    declarationsAt(String.raw`(define a "\"") (define b 1) `, 30)
      .flat()
      .map(({ name }) => name)
  ).toEqual(["a", "b"]);
});
