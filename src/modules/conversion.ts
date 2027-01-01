import { SchemeChar } from "../stdlib/char";
import { DataType } from "@sourceacademy/conductor/types";
import type { IDataHandler, TypedValue } from "@sourceacademy/conductor/types";
import * as stdlib from "../stdlib/base";
import { NumberType, SchemeInteger, SchemeReal } from "../stdlib/core-math";
import { formatSchemeValue } from "../utils/scheme-format";

type Value = TypedValue<DataType>;

/** A value only its module can look into, such as a rune. */
export class ModuleValue {
  constructor(
    readonly id: any,
    private readonly text: string
  ) {}

  toString(): string {
    return this.text;
  }
}

type ModuleProcedure = ((...args: any[]) => Promise<any>) & {
  moduleClosure: TypedValue<DataType.CLOSURE>;
};

/** Converts between Scheme values and those that modules take and give. */
export class Conversion {
  constructor(
    private readonly handler: IDataHandler,
    private readonly flushOutput: () => void,
    // The same module value has to stay the same Scheme object, for eq?
    private readonly opaques = new Map<unknown, ModuleValue>()
  ) {}

  async toModule(value: any): Promise<Value> {
    if (value === undefined) return { type: DataType.VOID, value: undefined };
    if (value === null) return { type: DataType.EMPTY_LIST, value: null };
    // Modules have no type for characters
    if (value instanceof SchemeChar) {
      return { type: DataType.CONST_STRING, value: value.value };
    }
    switch (typeof value) {
      case "boolean":
        return { type: DataType.BOOLEAN, value };
      case "number":
        return { type: DataType.NUMBER, value };
      case "string":
        return { type: DataType.CONST_STRING, value };
      case "function":
        return (value as ModuleProcedure).moduleClosure ?? this.closure(value);
    }
    if (value instanceof ModuleValue) {
      return { type: DataType.OPAQUE, value: value.id };
    }
    if (
      value.numberType !== undefined &&
      value.numberType !== NumberType.COMPLEX
    ) {
      return {
        type: DataType.NUMBER,
        value:
          value.numberType === NumberType.INTEGER
            ? Number(value.toString())
            : value.coerce(),
      };
    }
    if (Array.isArray(value)) {
      if ((value as any).pair === true) {
        return this.handler.pair_make(
          await this.toModule(value[0]),
          await this.toModule(value[1])
        );
      }
      const array = await this.handler.array_make(DataType.ANY, value.length, {
        type: DataType.VOID,
        value: undefined,
      } as any);
      for (let i = 0; i < value.length; i++) {
        await this.handler.array_set(
          array as any,
          i,
          await this.toModule(value[i])
        );
      }
      return array;
    }
    throw new Error(
      `Cannot pass ${formatSchemeValue(value)} to a module function`
    );
  }

  private closure(procedure: any): Promise<Value> {
    const params: { type: string }[] | undefined = procedure.params;
    const rest = params?.findIndex(param => param.type === "RestElement") ?? 0;
    const isVararg = rest !== -1 || params === undefined;
    const arity = params === undefined ? 0 : rest === -1 ? params.length : rest;
    return this.handler.closure_make(
      { returnType: DataType.ANY, args: Array(arity).fill(DataType.ANY) },
      // A module may call this after the program has ended, so its output is sent here
      async function* (this: Conversion, ...args: Value[]) {
        try {
          const values: any[] = [];
          for (const arg of args) {
            values.push(await this.fromModule(arg));
          }
          return await this.toModule(await procedure(...values));
        } finally {
          this.flushOutput();
        }
      }.bind(this),
      undefined,
      // @ts-ignore - the handler's fourth parameter is missing from the interface
      isVararg
    );
  }

  async fromModule(value: Value): Promise<any> {
    switch (value.type) {
      case DataType.VOID:
        return undefined;
      case DataType.EMPTY_LIST:
        return null;
      case DataType.BOOLEAN:
      case DataType.CONST_STRING:
        return value.value;
      case DataType.NUMBER:
        // Modules have only one kind of number; a whole one is most useful exact
        return Number.isSafeInteger(value.value)
          ? SchemeInteger.build(value.value as number)
          : SchemeReal.build(value.value as number);
      case DataType.INTEGER:
        return SchemeInteger.build(value.value as bigint);
      case DataType.PAIR:
        return stdlib.cons(
          await this.fromModule(await this.handler.pair_head(value as any)),
          await this.fromModule(await this.handler.pair_tail(value as any))
        );
      case DataType.ARRAY: {
        const array = value as TypedValue<DataType.ARRAY, DataType.VOID>;
        const length = await this.handler.array_length(array);
        const elements: any[] = [];
        for (let i = 0; i < length; i++) {
          elements.push(
            await this.fromModule(await this.handler.array_get(array, i))
          );
        }
        return elements;
      }
      case DataType.CLOSURE:
        return this.procedure(value as TypedValue<DataType.CLOSURE>);
      case DataType.OPAQUE:
        return this.opaque(value as TypedValue<DataType.OPAQUE>);
      default:
        throw new Error(
          `Unsupported module value of type ${(value as Value).type}`
        );
    }
  }

  private procedure(closure: TypedValue<DataType.CLOSURE>): ModuleProcedure {
    const call = async (...args: any[]) => {
      const values: Value[] = [];
      for (const arg of args) {
        values.push(await this.toModule(arg));
      }
      const steps = this.handler.closure_call(closure, values, DataType.ANY);
      let step = await steps.next();
      while (!step.done) {
        step = await steps.next();
      }
      return this.fromModule(step.value);
    };
    return Object.assign(call, { moduleClosure: closure });
  }

  private async opaque(value: TypedValue<DataType.OPAQUE>) {
    let wrapper = this.opaques.get(value.value);
    if (!wrapper) {
      const content: any = await this.handler.opaque_get(value);
      wrapper = new ModuleValue(
        value.value,
        content?.toReplString?.() ?? "#<module value>"
      );
      this.opaques.set(value.value, wrapper);
    }
    return wrapper;
  }
}
