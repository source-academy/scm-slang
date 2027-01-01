import type { Control, Stash } from "./types.js";
import type { Environment } from "./environment.js";
import type { Scheduler } from "./scheduler.js";

export interface CseContext {
  control: Control;
  stash: Stash;
  env: Environment;
  /** Set by the concurrent evaluator, whose programs can start threads. */
  scheduler?: Scheduler;
}
