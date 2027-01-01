// Turns the data that eval is given into a program, by way of the parser of source code, so that
// each special form is defined once.

import type * as es from "estree";
import { _Symbol } from "../stdlib/base";
import { keywords } from "../transpiler/lexer/scheme-lexer";
import { SchemeParser } from "../transpiler/parser";
import { Datum } from "../transpiler/types/tokens/datum";
import { Group } from "../transpiler/types/tokens/group";
import { Token } from "../transpiler/types/tokens/token";
import { TokenType } from "../transpiler/types/tokens/token-type";
import { Redefiner, Simplifier, Transpiler } from "../transpiler/visitors";

// The chapter that has eval
const CHAPTER = 4;

const AFFECTORS = new Map<string, [TokenType, string]>([
  ["quote", [TokenType.APOSTROPHE, "'"]],
  ["quasiquote", [TokenType.BACKTICK, "`"]],
  ["unquote", [TokenType.COMMA, ","]],
  ["unquote-splicing", [TokenType.COMMA_AT, ",@"]],
]);

function token(type: TokenType, lexeme: string, literal?: unknown): Token {
  return new Token(type, lexeme, literal, 0, 0, 1, 1);
}

function isPair(value: any): value is [unknown, unknown] {
  return Array.isArray(value) && (value as any).pair === true;
}

// (quote x) and its like, as the group that 'x is read as. What is quoted is handed on as the
// value it is, without a walk through it, unless a quasiquotation may have unquotes in it.
function toAffected(value: unknown, quasiquoted: boolean): Datum | undefined {
  if (!isPair(value) || !(value[0] instanceof _Symbol)) {
    return undefined;
  }
  const affector = AFFECTORS.get(value[0].sym);
  const rest = value[1];
  if (!affector || !isPair(rest) || rest[1] !== null) {
    return undefined;
  }
  const [type] = affector;
  const operand =
    type === TokenType.APOSTROPHE && !quasiquoted
      ? token(TokenType.VALUE, "value", rest[0])
      : toDatum(rest[0], quasiquoted || type === TokenType.BACKTICK);
  return Group.build([token(...affector), operand]);
}

function toDatum(value: unknown, quasiquoted = false): Datum {
  // A vector that may hold an unquote is rebuilt; any other is handed on as itself
  if (
    quasiquoted &&
    Array.isArray(value) &&
    !isPair(value) &&
    value.some(isPair)
  ) {
    const elements = value.map(element => toDatum(element, quasiquoted));
    return Group.build([
      token(TokenType.HASH_VECTOR, "#"),
      Group.build([
        token(TokenType.LEFT_PAREN, "("),
        ...elements,
        token(TokenType.RIGHT_PAREN, ")"),
      ]),
    ]);
  }
  if (value instanceof _Symbol) {
    const name = value.sym;
    return token(keywords.get(name) ?? TokenType.IDENTIFIER, name);
  }
  if (value !== null && !isPair(value)) {
    return token(TokenType.VALUE, "value", value);
  }
  const affected = toAffected(value, quasiquoted);
  if (affected) {
    return affected;
  }
  const elements: Datum[] = [token(TokenType.LEFT_PAREN, "(")];
  let rest: unknown = value;
  while (isPair(rest)) {
    elements.push(toDatum(rest[0], quasiquoted));
    rest = rest[1];
  }
  if (rest !== null) {
    elements.push(token(TokenType.DOT, "."), toDatum(rest, quasiquoted));
  }
  elements.push(token(TokenType.RIGHT_PAREN, ")"));
  return Group.build(elements);
}

export function datumToProgram(value: unknown): es.Program {
  // The empty list as a whole expression is its own value
  const datum =
    value === null ? token(TokenType.VALUE, "value", null) : toDatum(value);
  const expression = new SchemeParser("", [], CHAPTER).parseDatum(datum);
  const simplified = Simplifier.create().simplify([expression]);
  return Transpiler.create().transpile(Redefiner.create().redefine(simplified));
}
