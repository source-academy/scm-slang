/**
 * SchemeEvaluator: Conductor integration for scm-slang
 *
 * This class bridges the Source Academy conductor interface with scm-slang's
 * internal evaluation pipeline.
 *
 * Adapted from py-slang's PyEvaluator.
 */

// @ts-ignore - conductor is ESM, we're CommonJS; dynamic import in src/index.ts handles this
import { BasicEvaluator } from "@sourceacademy/conductor/runner";
// @ts-ignore - same reason
import {
  EvaluatorError,
  EvaluatorRuntimeError,
} from "@sourceacademy/conductor/common";
// @ts-ignore - same reason
import type { IRunnerPlugin } from "@sourceacademy/conductor/runner/types";
import { ModuleLoaderRunnerPlugin } from "@sourceacademy/runner-module-loader";
import type { Finished, Result } from "../types.js";
import type { CseContext } from "../cse-machine/context.js";
import { runInContext } from "../runner/schemeRunner.js";
import { FULL_CHAPTER } from "../stdlib/chapters.js";
import { toResult } from "../utils/scheme-format.js";
import { registerAutoCompletePlugin } from "./autocomplete/index.js";
import { Conversion } from "../modules/conversion.js";
import { SchemeDataHandler } from "../modules/dataHandler.js";
import type { Modules } from "../modules/importModules.js";

interface IOptions {
  chapter: number;
  isPrelude: boolean;
  envSteps: number;
  stepLimit: number;
}

const defaultOptions: IOptions = {
  chapter: FULL_CHAPTER,
  isPrelude: false,
  envSteps: 100000,
  stepLimit: 100000,
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// A module plugin reaches the data through the evaluator it is given
function withData(evaluator: object, handler: SchemeDataHandler): any {
  return new Proxy(evaluator, {
    get(target, property, receiver) {
      if (property in handler) {
        const value = Reflect.get(handler, property, handler);
        return typeof value === "function" ? value.bind(handler) : value;
      }
      return Reflect.get(target, property, receiver);
    },
  });
}

export default class SchemeEvaluator extends BasicEvaluator {
  private context: CseContext | undefined;
  private options: IOptions;
  private readonly modules: (flushOutput: () => void) => Modules;
  private static handlersRegistered = false;

  constructor(conductor: IRunnerPlugin, chapter: number = FULL_CHAPTER) {
    super(conductor);
    this.context = undefined;
    this.options = { ...defaultOptions, chapter };
    registerAutoCompletePlugin(conductor, chapter);

    const handler = new SchemeDataHandler();
    const loader = conductor.registerPlugin(
      ModuleLoaderRunnerPlugin,
      conductor,
      withData(this, handler)
    );
    let conversion: Conversion | undefined;
    this.modules = flushOutput => ({
      load: name => loader.requestModule(name),
      conversion: (conversion ??= new Conversion(handler, flushOutput)),
    });

    if (!SchemeEvaluator.handlersRegistered && typeof self !== "undefined") {
      SchemeEvaluator.handlersRegistered = true;
      const handler = (event: any) => {
        const error = event?.reason ?? event?.error ?? event;
        this.conductor.sendError(new EvaluatorError(messageOf(error)));
      };

      self.addEventListener("unhandledrejection", handler);
      self.addEventListener("error", handler);
    }
  }

  async evaluateChunk(chunk: string): Promise<string | object | undefined> {
    try {
      const result = await runInContext(chunk, this.context, {
        ...this.options,
        modules: this.modules,
        output: (text: string) => {
          this.conductor.sendOutput(text);
        },
      });
      this.context = result.context as CseContext;

      if (result && typeof result === "object" && result.status === "error") {
        const error = (result as any).error ?? result;
        this.conductor.sendError(new EvaluatorRuntimeError(messageOf(error)));
        return;
      }

      if (
        result &&
        typeof result === "object" &&
        result.status === "finished"
      ) {
        return toResult((result as Finished).value);
      }
      return this.formatResult(result);
    } catch (error) {
      this.conductor.sendError(new EvaluatorError(messageOf(error)));
    }
  }

  private formatResult(result: any): string {
    // Handle Result type if it comes from a runner
    if (result && typeof result === "object" && result.status === "finished") {
      const finished = result as Finished;
      return finished.representation.toString(finished.value);
    } else if (
      result &&
      typeof result === "object" &&
      result.status === "suspended-cse-eval"
    ) {
      return "[suspended]";
    }

    // Handle raw values
    if (result === undefined) {
      return "undefined";
    }
    if (result === null) {
      return "null";
    }
    if (typeof result === "string") {
      return `"${result}"`;
    }
    if (typeof result === "number") {
      return String(result);
    }
    if (typeof result === "boolean") {
      return result ? "#t" : "#f";
    }
    if (Array.isArray(result)) {
      const elements = result.map(v => this.formatResultValue(v)).join(" ");
      return `(${elements})`;
    }

    return String(result);
  }

  private formatResultValue(value: any): string {
    if (value === null) return "null";
    if (typeof value === "string") return `"${value}"`;
    if (typeof value === "number") return String(value);
    if (typeof value === "boolean") return value ? "#t" : "#f";
    if (Array.isArray(value)) {
      const elements = value.map(v => this.formatResultValue(v)).join(" ");
      return `(${elements})`;
    }
    return String(value);
  }
}
