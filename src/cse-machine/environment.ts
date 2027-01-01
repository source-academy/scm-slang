import * as stdlib from "../stdlib/base.js";
import { decode, encode } from "../index.js";
import { evalSchemeExpression } from "./evaluator.js";
import { formatSchemeValue } from "../utils/scheme-format.js";
import { FULL_CHAPTER, isInChapter } from "../stdlib/chapters.js";

export interface Environment {
  values: Map<string, any>;
  parent: Environment | null;
  /** Sends what display has written of an unfinished line; set on the global environment. */
  flush?: () => void;
  /** What read does; set on the global environment by a host that has input. */
  nextDatum?: () => Promise<unknown>;
}

export function createEnvironment(parent: Environment | null): Environment {
  return {
    values: new Map(),
    parent,
  };
}

export function createGlobalEnvironment(
  output?: (text: string) => void,
  chapter: number = FULL_CHAPTER
): Environment {
  const env = createEnvironment(null);

  for (const [encodedKey, value] of Object.entries(stdlib)) {
    env.values.set(encodedKey, value);
    const decodedKey = decode(encodedKey);
    if (decodedKey !== encodedKey) {
      env.values.set(decodedKey, value);
    }
  }

  if ((stdlib as any).make_number) {
    env.values.set("make_number", (stdlib as any).make_number);
  }

  if (!env.values.has("make_number")) {
    const coreImport = require("../stdlib/core-math");
    if (coreImport.make_number) {
      env.values.set("make_number", coreImport.make_number);
    }
  }

  env.values.set("eval", (schemeExpr: any, currentEnv?: Environment) => {
    const envToUse = currentEnv ?? env;
    return evalSchemeExpression(schemeExpr, envToUse);
  });

  // MIT Scheme's name for the global environment, which SICP passes to eval
  env.values.set("user-initial-environment", env);

  // The parser writes this name for the missing alternative of an if
  env.values.set("undefined", undefined);

  env.values.set("true", true);
  env.values.set("false", false);

  // display does not end its line: what it writes is sent when newline ends the line,
  // or when the program ends
  let line = "";
  env.flush = () => {
    if (line !== "") {
      output?.(line);
      line = "";
    }
  };
  env.values.set("newline", () => {
    output?.(line);
    line = "";
  });

  env.values.set("read", () => {
    if (!env.nextDatum) {
      throw new Error("read: this program has no input to read from");
    }
    return env.nextDatum();
  });

  env.values.set("display", (value: any) => {
    line += formatSchemeValue(value, { quoteStrings: false });
    // Like Python's print: the value shown is not also the value of the call
    return undefined;
  });

  for (const name of [...env.values.keys()]) {
    if (!isInChapter(decode(name), chapter)) {
      env.values.delete(name);
    }
  }

  return env;
}

function lookupInEnv(
  env: Environment,
  name: string
): { found: boolean; value?: any } {
  let current: Environment | null = env;
  while (current !== null) {
    if (current.values.has(name)) {
      return { found: true, value: current.values.get(name) };
    }
    current = current.parent;
  }
  return { found: false };
}

function getNameVariants(name: string): string[] {
  const variants = [name, encode(name), decode(name)];
  const unique: string[] = [];
  for (const variant of variants) {
    if (!unique.includes(variant)) {
      unique.push(variant);
    }
  }
  return unique;
}

export function lookupVariable(name: string, env: Environment): any {
  const variants = getNameVariants(name);
  let current: Environment | null = env;

  while (current !== null) {
    for (const variant of variants) {
      if (current.values.has(variant)) {
        return current.values.get(variant);
      }
    }
    current = current.parent;
  }

  throw new Error(`Undefined variable: ${name}`);
}

export function defineVariable(
  name: string,
  value: any,
  env: Environment
): void {
  for (const variant of getNameVariants(name)) {
    env.values.set(variant, value);
  }
}

function findEnvWithName(env: Environment, name: string): Environment | null {
  let current: Environment | null = env;
  while (current !== null) {
    if (current.values.has(name)) {
      return current;
    }
    current = current.parent;
  }
  return null;
}

export function setVariable(name: string, value: any, env: Environment): any {
  for (const variant of getNameVariants(name)) {
    const targetEnv = findEnvWithName(env, variant);
    if (targetEnv) {
      for (const other of getNameVariants(name)) {
        targetEnv.values.set(other, value);
      }
      return value;
    }
  }

  throw new Error(`Undefined variable: ${name}`);
}
