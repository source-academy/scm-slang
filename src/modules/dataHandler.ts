import { DataType } from "@sourceacademy/conductor/types";
import type {
  ArrayIdentifier,
  ClosureIdentifier,
  ExternCallable,
  IDataHandler,
  IFunctionSignature,
  OpaqueIdentifier,
  PairIdentifier,
  TypedValue,
} from "@sourceacademy/conductor/types";

type Value = TypedValue<DataType>;
type Closure = {
  sig: IFunctionSignature<any, any>;
  func: ExternCallable<any, any>;
  isVararg: boolean;
};

const DEFAULTS: Partial<Record<DataType, Value>> = {
  [DataType.NUMBER]: { type: DataType.NUMBER, value: 0 },
  [DataType.INTEGER]: { type: DataType.INTEGER, value: BigInt(0) },
  [DataType.BOOLEAN]: { type: DataType.BOOLEAN, value: false },
  [DataType.CONST_STRING]: { type: DataType.CONST_STRING, value: "" },
  [DataType.VOID]: { type: DataType.VOID, value: undefined },
  [DataType.EMPTY_LIST]: { type: DataType.EMPTY_LIST, value: null },
};

const TYPE_NAMES: Record<DataType, string> = {
  [DataType.VOID]: "no value",
  [DataType.BOOLEAN]: "boolean",
  [DataType.NUMBER]: "number",
  [DataType.CONST_STRING]: "string",
  [DataType.EMPTY_LIST]: "empty list",
  [DataType.PAIR]: "pair",
  [DataType.ARRAY]: "vector",
  [DataType.CLOSURE]: "procedure",
  [DataType.OPAQUE]: "module value",
  [DataType.LIST]: "list",
  [DataType.ANY]: "any value",
  [DataType.INTEGER]: "integer",
};

// Pairs may cross the module boundary as two-element arrays, and the other way round
function matches(actual: DataType, expected: DataType): boolean {
  switch (expected) {
    case DataType.ANY:
      return true;
    case DataType.LIST:
      return [DataType.PAIR, DataType.EMPTY_LIST, DataType.ARRAY].includes(
        actual
      );
    case DataType.PAIR:
      return actual === DataType.PAIR || actual === DataType.ARRAY;
    case DataType.ARRAY:
      return actual === DataType.ARRAY || actual === DataType.PAIR;
    default:
      return actual === expected;
  }
}

function expectType(what: string, actual: DataType, expected: DataType): void {
  if (!matches(actual, expected)) {
    throw new Error(
      `${what}: expected ${TYPE_NAMES[expected]}, got ${TYPE_NAMES[actual]}`
    );
  }
}

/** Holds the values that modules share with Scheme programs, by identifier. */
export class SchemeDataHandler implements IDataHandler {
  readonly hasDataInterface = true as const;
  private readonly values = new Map<
    number,
    { type: DataType; value: unknown }
  >();
  private nextId = 0;

  private store(type: DataType, value: unknown): any {
    this.values.set(this.nextId, { type, value });
    return this.nextId++;
  }

  // A module reads identifiers from its arguments without looking at their types, and a
  // number must not pass for the identifier of something else
  private load<T>(reference: Value, ...types: DataType[]): T {
    expectType("module argument", reference.type, types[0]);
    const stored = this.values.get(reference.value as unknown as number);
    if (!stored || !types.includes(stored.type)) {
      throw new Error(`Unknown module value: ${String(reference.value)}`);
    }
    return stored.value as T;
  }

  async pair_make(head: Value, tail: Value) {
    const value: PairIdentifier = this.store(DataType.PAIR, [head, tail]);
    return { type: DataType.PAIR as const, value };
  }

  private cells(p: TypedValue<DataType.PAIR>): Value[] {
    const stored = this.load<Value[] | { elements: Value[] }>(
      p,
      DataType.PAIR,
      DataType.ARRAY
    );
    return Array.isArray(stored) ? stored : stored.elements;
  }

  async pair_head(p: TypedValue<DataType.PAIR>) {
    return this.cells(p)[0];
  }

  async pair_sethead(p: TypedValue<DataType.PAIR>, value: Value) {
    this.cells(p)[0] = value;
  }

  async pair_tail(p: TypedValue<DataType.PAIR>) {
    return this.cells(p)[1];
  }

  async pair_settail(p: TypedValue<DataType.PAIR>, value: Value) {
    this.cells(p)[1] = value;
  }

  async pair_assert(
    p: TypedValue<DataType.PAIR>,
    headType?: DataType,
    tailType?: DataType
  ) {
    const [head, tail] = this.cells(p);
    if (headType !== undefined) expectType("head", head.type, headType);
    if (tailType !== undefined) expectType("tail", tail.type, tailType);
  }

  async array_make<T extends DataType>(
    type: T,
    length: number,
    init?: TypedValue<NoInfer<T>>
  ) {
    const fill = init ?? DEFAULTS[type];
    if (fill === undefined) {
      throw new Error(`A vector of ${TYPE_NAMES[type]} needs an initial value`);
    }
    const value: ArrayIdentifier<T> = this.store(DataType.ARRAY, {
      type,
      elements: new Array(length).fill(fill),
    });
    return { type: DataType.ARRAY as const, value };
  }

  private array(a: TypedValue<DataType.ARRAY, any>) {
    return this.load<{ type: DataType; elements: Value[] }>(
      a,
      DataType.ARRAY,
      DataType.PAIR
    );
  }

  private index(a: TypedValue<DataType.ARRAY, any>, index: number) {
    const { elements } = this.array(a);
    if (!Number.isInteger(index) || index < 0 || index >= elements.length) {
      throw new Error(
        `Index ${index} is out of range for a vector of length ${elements.length}`
      );
    }
    return index;
  }

  async array_length(a: TypedValue<DataType.ARRAY>) {
    return this.array(a).elements.length;
  }

  async array_get(a: TypedValue<DataType.ARRAY, any>, index: number) {
    return this.array(a).elements[this.index(a, index)] as any;
  }

  async array_type<T extends DataType>(a: TypedValue<DataType.ARRAY, T>) {
    return this.array(a).type as T;
  }

  async array_set(
    a: TypedValue<DataType.ARRAY, any>,
    index: number,
    value: Value
  ) {
    const array = this.array(a);
    expectType("vector element", value.type, array.type ?? DataType.ANY);
    array.elements[this.index(a, index)] = value;
  }

  async array_assert<T extends DataType>(
    a: TypedValue<DataType.ARRAY>,
    type?: T,
    length?: number
  ) {
    const array = this.array(a);
    if (type !== undefined && array.type !== type) {
      throw new Error(`Expected a vector of ${TYPE_NAMES[type]}`);
    }
    if (length !== undefined && array.elements.length !== length) {
      throw new Error(`Expected a vector of length ${length}`);
    }
  }

  async closure_make<
    const Arg extends readonly DataType[],
    const Ret extends DataType,
  >(
    sig: IFunctionSignature<Arg, Ret>,
    func: ExternCallable<Arg, Ret>,
    _dependsOn?: (Value | null)[],
    isVararg = false
  ) {
    const value: ClosureIdentifier<Ret> = this.store(DataType.CLOSURE, {
      sig,
      func,
      isVararg,
    });
    return { type: DataType.CLOSURE as const, value };
  }

  async closure_is_vararg(c: TypedValue<DataType.CLOSURE>) {
    return this.load<Closure>(c, DataType.CLOSURE).isVararg;
  }

  async closure_arity(c: TypedValue<DataType.CLOSURE>) {
    return this.load<Closure>(c, DataType.CLOSURE).sig.args.length;
  }

  private checkArity(c: TypedValue<DataType.CLOSURE>, count: number): Closure {
    const closure = this.load<Closure>(c, DataType.CLOSURE);
    const arity = closure.sig.args.length;
    if (count < arity || (!closure.isVararg && count > arity)) {
      throw new Error(`Expected ${arity} arguments, got ${count}`);
    }
    return closure;
  }

  async closure_arity_assert(
    c: TypedValue<DataType.CLOSURE>,
    arity: number
  ): Promise<void> {
    this.checkArity(c, arity);
  }

  async *closure_call<T extends DataType>(
    c: TypedValue<DataType.CLOSURE, T>,
    args: Value[],
    returnType: T
  ): AsyncGenerator<void, TypedValue<NoInfer<T>>, undefined> {
    const closure = this.checkArity(c, args.length);
    closure.sig.args.forEach((type: DataType, i: number) =>
      expectType(`argument ${i + 1}`, args[i].type, type)
    );
    const result = yield* closure.func(...(args as any));
    expectType("return value", result.type, returnType);
    return result as TypedValue<NoInfer<T>>;
  }

  async *closure_call_unchecked<T extends DataType>(
    c: TypedValue<DataType.CLOSURE, T>,
    args: Value[]
  ): AsyncGenerator<void, TypedValue<NoInfer<T>>, undefined> {
    const { func } = this.load<Closure>(c, DataType.CLOSURE);
    return (yield* func(...(args as any))) as TypedValue<NoInfer<T>>;
  }

  async opaque_make(value: unknown, immutable = false) {
    const id: OpaqueIdentifier = this.store(DataType.OPAQUE, {
      value,
      immutable,
    });
    return { type: DataType.OPAQUE as const, value: id };
  }

  async opaque_get(o: TypedValue<DataType.OPAQUE>) {
    return this.load<{ value: any }>(o, DataType.OPAQUE).value;
  }

  async opaque_update(o: TypedValue<DataType.OPAQUE>, value: unknown) {
    const opaque = this.load<{ value: unknown; immutable: boolean }>(
      o,
      DataType.OPAQUE
    );
    if (opaque.immutable) {
      throw new Error("This module value cannot be changed");
    }
    opaque.value = value;
  }

  // Values live as long as the evaluator, so there is no lifetime to tie
  async tie() {}
  async untie() {}

  async list(...elements: Value[]) {
    let list: any = { type: DataType.EMPTY_LIST, value: null };
    for (let i = elements.length - 1; i >= 0; i--) {
      list = await this.pair_make(elements[i], list);
    }
    return list as TypedValue<DataType.LIST>;
  }

  async list_to_vec(xs: TypedValue<DataType.LIST>) {
    let current = xs as Value;
    if (current.type === DataType.ARRAY) {
      return this.array(current as TypedValue<DataType.ARRAY>).elements;
    }
    const elements: Value[] = [];
    while (current.type !== DataType.EMPTY_LIST) {
      expectType("list", current.type, DataType.PAIR);
      const [head, tail] = this.cells(current as TypedValue<DataType.PAIR>);
      elements.push(head);
      current = tail;
    }
    return elements;
  }

  async is_list(xs: TypedValue<DataType.LIST>) {
    return this.list_to_vec(xs).then(
      () => true,
      () => false
    );
  }

  async length(xs: TypedValue<DataType.LIST>) {
    return (await this.list_to_vec(xs)).length;
  }

  async *accumulate<T extends DataType>(
    op: TypedValue<DataType.CLOSURE, T>,
    initial: TypedValue<T>,
    sequence: TypedValue<DataType.LIST>,
    resultType: T
  ): AsyncGenerator<void, TypedValue<NoInfer<T>>, undefined> {
    const elements = await this.list_to_vec(sequence);
    let result: any = initial;
    for (let i = elements.length - 1; i >= 0; i--) {
      result = yield* this.closure_call(op, [elements[i], result], resultType);
    }
    return result;
  }
}
