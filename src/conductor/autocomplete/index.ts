// The packages are ESM and scm-slang is CommonJS; esbuild and Jest resolve them.
// @ts-ignore
import {
  CompletionItemKind,
  WEB_PLUGIN_ID,
} from "@sourceacademy/common-autocomplete";
// @ts-ignore
import type {
  AnalysisHover,
  AnalysisPosition,
  AnalysisRange,
  AutoCompleteEntry,
  SyntaxHighlightData,
} from "@sourceacademy/common-autocomplete";
// @ts-ignore
import type { IChannel, IConduit } from "@sourceacademy/conductor/conduit";
// @ts-ignore
import type { IRunnerPlugin } from "@sourceacademy/conductor/runner/types";
// @ts-ignore
import { BaseAutoCompleteRunnerPlugin } from "@sourceacademy/runner-autocomplete";

import { isInChapter } from "../../stdlib/chapters.js";
import { documentationOf, toDocHTML } from "./docs.js";
import schemeMode, { specialForms } from "./mode.js";
import { declarationsAt, nameAt } from "./names.js";

function offsetOf(code: string, line: number, column: number): number {
  const lines = code.split("\n");
  const before = lines.slice(0, line).reduce((sum, l) => sum + l.length + 1, 0);
  return Math.min(
    before + Math.min(column, lines[line]?.length ?? 0),
    code.length
  );
}

function positionOf(code: string, offset: number): AnalysisPosition {
  const lines = code.slice(0, offset).split("\n");
  return { line: lines.length - 1, character: lines[lines.length - 1].length };
}

function isSubsequence(query: string, name: string): boolean {
  let i = 0;
  for (const char of name) {
    if (char === query[i]) i++;
  }
  return i === query.length;
}

const libraryNames = (names: Iterable<string>, chapter: number) =>
  [...names].filter(name => isInChapter(name, chapter)).sort();

export default class AutoCompletePlugin extends BaseAutoCompleteRunnerPlugin {
  private readonly chapter: number;
  private readonly documentation: ReturnType<typeof documentationOf>;

  constructor(
    conduit: IConduit,
    channels: IChannel<any>[],
    chapter: number,
    concurrent = false
  ) {
    super(conduit, channels);
    this.chapter = chapter;
    this.documentation = documentationOf(concurrent);
  }

  get mode(): SyntaxHighlightData {
    return schemeMode(this.chapter);
  }

  /** `row` is 1-based and `column` 0-based. */
  autocomplete(code: string, row: number, column: number): AutoCompleteEntry[] {
    const offset = offsetOf(code, row - 1, column);
    const query = /[^\s()\[\];"'`,|]*$/.exec(code.slice(0, offset))![0];
    if (!query) return [];
    const start = offset - query.length;
    // What is being typed is not yet a name of the program
    const rest =
      code.slice(0, start) + " ".repeat(query.length) + code.slice(offset);

    const entries: AutoCompleteEntry[] = [];
    const seen = new Set<string>();
    const add = (
      name: string,
      meta: CompletionItemKind,
      score: number,
      docHTML?: string
    ) => {
      if (seen.has(name) || !isSubsequence(query, name)) return;
      seen.add(name);
      entries.push({ name, meta, score, ...(docHTML && { docHTML }) });
    };

    const levels = declarationsAt(rest, start);
    levels.forEach((level, depth) => {
      for (const { name, isProcedure } of level) {
        const meta = isProcedure
          ? CompletionItemKind.Function
          : CompletionItemKind.Variable;
        add(name, meta, levels.length - depth);
      }
    });
    for (const form of specialForms(this.chapter)) {
      add(form, CompletionItemKind.Keyword, 0);
    }
    for (const name of libraryNames(this.documentation.keys(), this.chapter)) {
      const doc = this.documentation.get(name)!;
      const meta = doc.isProcedure
        ? CompletionItemKind.Function
        : CompletionItemKind.Variable;
      add(name, meta, 0, toDocHTML(doc));
    }
    return entries;
  }

  /** The documentation of a name of the library; a name that the program declares has none. */
  override hover(
    code: string,
    position: AnalysisPosition
  ): AnalysisHover | null {
    const offset = offsetOf(code, position.line, position.character);
    const found = nameAt(code, offset);
    if (!found || !isInChapter(found.name, this.chapter)) return null;
    const doc = this.documentation.get(found.name);
    const declared = declarationsAt(code, offset).some(level =>
      level.some(({ name }) => name === found.name)
    );
    if (!doc || declared) return null;
    const range = {
      start: positionOf(code, found.from),
      end: positionOf(code, found.to),
    };
    return { range, docHTML: toDocHTML(doc) };
  }
}

export function registerAutoCompletePlugin(
  conductor: IRunnerPlugin,
  chapter: number,
  concurrent = false
): void {
  conductor.registerPlugin(AutoCompletePlugin, chapter, concurrent);
  void conductor.hostLoadPlugin(WEB_PLUGIN_ID);
}
