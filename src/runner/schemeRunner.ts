/**
 * Orchestrates the Scheme evaluation pipeline:
 *   source code → schemeParse() → ESTree AST
 *              → evaluate() → CSE Machine execution
 *              → Result (Finished | Error | SuspendedCseEval)
 */

import { schemeParse } from "../transpiler";
import { runCSEMachine } from "../cse-machine/runCSEMachine";
import { defineConcurrency, Scheduler } from "../cse-machine/scheduler";
import {
  createGlobalEnvironment,
  type Environment,
} from "../cse-machine/environment";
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
  /** Adds threads to the language: see docs/concurrency.md. */
  concurrent?: boolean;
  output?: (text: string) => void;
  /** Resolves to the text of the next datum for read. */
  input?: () => Promise<string>;
  modules?: (flushOutput: () => void) => Modules;
}

function datumReader(env: Environment, input: () => Promise<string>) {
  return async () => {
    env.flush?.();
    const datum = schemeParse(`'${await input()}`, 4);
    // only the first datum is quoted: anything after it would run as code
    if (datum.body.length !== 1) {
      throw new Error("read: expected a single datum");
    }
    return runCSEMachine(datum, { control: [], stash: [], env }).value;
  };
}

export async function runInContext(
  code: string,
  context: CseContext | undefined,
  options: Partial<IOptions> = {}
): Promise<Result> {
  const chapter = options.chapter ?? FULL_CHAPTER;
  // Macros are not implemented, so Full Scheme is parsed as §4
  const program = schemeParse(
    code,
    Math.min(chapter, 4),
    undefined,
    chapter === FULL_CHAPTER
  );
  const machine: CseContext = context ?? {
    control: [],
    stash: [],
    env: createGlobalEnvironment(options.output, chapter),
  };
  const env = machine.env;
  if (!context && options.concurrent) {
    machine.scheduler = new Scheduler();
    defineConcurrency(env, machine.scheduler);
  }
  if (options.input) {
    env.nextDatum = datumReader(env, options.input);
  }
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
