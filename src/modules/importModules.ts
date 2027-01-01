import type * as es from "estree";
import type {
  DataType,
  IDataHandler,
  TypedValue,
} from "@sourceacademy/conductor/types";
import { defineVariable, type Environment } from "../cse-machine/environment";
import { decode } from "../index";
import { Conversion, type ModuleValue } from "./conversion";

export type LoadModule = (name: string) => Promise<{
  exports: readonly { symbol: string; value: TypedValue<DataType> }[];
}>;

export interface Modules {
  load: LoadModule;
  conversion: Conversion;
}

/**
 * The modules of one evaluator. Each run converts with its own environment's output, which a
 * procedure it gives to a module may write to later.
 */
export function createModules(
  load: LoadModule,
  handler: IDataHandler
): (flushOutput: () => void) => Modules {
  const opaques = new Map<unknown, ModuleValue>();
  return flushOutput => ({
    load,
    conversion: new Conversion(handler, flushOutput, opaques),
  });
}

/** Defines what the program imports, before it runs. */
export async function importModules(
  program: es.Program,
  env: Environment,
  modules: Modules | undefined
): Promise<void> {
  for (const node of program.body) {
    if (node.type !== "ImportDeclaration") continue;
    const moduleName = String(node.source.value);
    if (!modules) {
      throw new Error(
        `Cannot import "${moduleName}": modules are not available here`
      );
    }

    let exports;
    try {
      ({ exports } = await modules.load(moduleName));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Cannot load module "${moduleName}": ${reason}`);
    }

    for (const specifier of node.specifiers as es.ImportSpecifier[]) {
      const name = decode((specifier.imported as es.Identifier).name);
      const found = exports.find(({ symbol }) => symbol === name);
      if (!found) {
        throw new Error(`Module "${moduleName}" has no export "${name}"`);
      }
      defineVariable(
        specifier.local.name,
        await modules.conversion.fromModule(found.value),
        env
      );
    }
  }
}
