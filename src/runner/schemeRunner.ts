/**
 * Orchestrates the Scheme evaluation pipeline:
 *   source code → schemeParse() → ESTree AST
 *              → evaluate() → CSE Machine execution
 *              → Result (Finished | Error | SuspendedCseEval)
 */

import { schemeParse } from "../transpiler";
import { runCSEMachine } from "../cse-machine/runCSEMachine";
import { createGlobalEnvironment } from "../cse-machine/environment";
import { importModules, type Modules } from "../modules/importModules";
import { Representation } from "../types";
import type { Finished, Result } from "../types";
import type { CseContext } from "../cse-machine/context";
import { formatSchemeValue } from "../utils/scheme-format";
import { FULL_CHAPTER } from "../stdlib/chapters";

export interface IOptions {
  isPrelude: boolean;
  envSteps: number;
  stepLimit: number;
  chapter: number;
  output?: (text: string) => void;
  modules?: (flushOutput: () => void) => Modules;
}

export async function runInContext(
  code: string,
  context: CseContext | undefined,
  options: Partial<IOptions> = {}
): Promise<Result> {
  const chapter = options.chapter ?? FULL_CHAPTER;
  // Macros are not implemented, so Full Scheme is parsed as §4
  const program = schemeParse(code, Math.min(chapter, 4));
  const machine: CseContext = context ?? {
    control: [],
    stash: [],
    env: createGlobalEnvironment(options.output, chapter),
  };
  const env = machine.env;
  await importModules(
    program,
    env,
    options.modules?.(() => env.flush?.())
  );
  const { value, context: updatedContext } = runCSEMachine(program, machine);

  const finished: Finished = {
    status: "finished",
    context: updatedContext,
    value: await value,
    representation: new Representation(v => formatSchemeValue(v)),
  };

  return finished;
}
