import * as es from "estree";
import type { Steps } from "../stdlib/procedure";
import type { Environment } from "./environment";

export type ControlItem = es.Node | Instruction;
export type Control = ControlItem[];
export type Stash = any[];

// A function, so that built-ins such as map and apply can call it like any other procedure
export interface Closure {
  (...args: any[]): any;
  tag: "closure";
  /** The name that it was first defined with. */
  schemeName?: string;
  params: es.Pattern[];
  body: es.BlockStatement | es.Expression;
  env: Environment;
}

export type Instruction =
  | { tag: "apply"; argCount: number; spreadMask: boolean[] }
  | { tag: "and"; operands: es.Expression[] }
  | { tag: "or"; operands: es.Expression[] }
  | { tag: "define"; name: string }
  | { tag: "assign"; name: string }
  | {
      tag: "branch";
      consequent: es.Expression;
      alternate?: es.Expression | null;
    }
  | { tag: "build-array"; spreadMask: boolean[] }
  | { tag: "push"; value: any }
  | { tag: "pop" }
  | { tag: "return" }
  | { tag: "restore"; env: Environment }
  | { tag: "resume"; steps: Steps }
  | { tag: "end-atomic" };

export function isInstruction(item: ControlItem): item is Instruction {
  return typeof item === "object" && item !== null && "tag" in item;
}
