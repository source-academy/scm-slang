export interface FormatOptions {
  quoteStrings?: boolean;
}

function isSchemeNumber(value: any): boolean {
  return (
    value &&
    typeof value === "object" &&
    typeof value.coerce === "function" &&
    "numberType" in value
  );
}

function isPair(value: any): boolean {
  return Array.isArray(value) && (value as any).pair === true;
}

// A pair or a vector, which can hold itself
const isContainer = (value: unknown): value is unknown[] =>
  Array.isArray(value);

/**
 * The pairs and vectors that a cycle goes back to. Labelling these is enough: every cycle has one,
 * and it is written out only once. The walk keeps its own stack, as a list may be very long.
 */
function cycleHeads(root: unknown): Set<unknown> {
  const heads = new Set<unknown>();
  if (!isContainer(root)) return heads;
  // Open while what it holds is being walked
  const open = new Map<unknown, boolean>();
  const stack: { node: unknown[]; next: number }[] = [];
  const enter = (node: unknown[]) => {
    open.set(node, true);
    stack.push({ node, next: 0 });
  };
  enter(root);
  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    if (top.next === top.node.length) {
      open.set(top.node, false);
      stack.pop();
      continue;
    }
    const child = top.node[top.next++];
    if (!isContainer(child)) continue;
    const state = open.get(child);
    if (state === undefined) enter(child);
    else if (state) heads.add(child);
  }
  return heads;
}

/** Writes a value, with the datum labels of R7RS where it has cycles, as in #0=(1 . #0#). */
export function formatSchemeValue(
  value: any,
  options: FormatOptions = {}
): string {
  const heads = cycleHeads(value);
  const labels = new Map<unknown, number>();

  const write = (value: any): string => {
    if (!heads.has(value)) return writeDatum(value);
    const label = labels.get(value);
    if (label !== undefined) return `#${label}#`;
    const next = labels.size;
    labels.set(value, next);
    return `#${next}=${writeDatum(value)}`;
  };

  const writePair = (pair: any): string => {
    const parts = [write(pair[0])];
    let rest = pair[1];
    // A pair with a label cannot be written as the rest of the list that leads to it
    while (isPair(rest) && !heads.has(rest)) {
      parts.push(write(rest[0]));
      rest = rest[1];
    }
    if (rest !== null) parts.push(".", write(rest));
    return `(${parts.join(" ")})`;
  };

  const writeDatum = (value: any): string => {
    if (value === undefined) return "undefined";
    if (value === null) return "()";
    // The number's own text: converting it to a JavaScript number first would lose exactness
    if (isSchemeNumber(value)) return value.toString();
    if (typeof value === "boolean") return value ? "#t" : "#f";
    if (typeof value === "string") {
      return (options.quoteStrings ?? true) ? writeString(value) : value;
    }
    if (typeof value === "number") return String(value);
    if (typeof value === "function") return "#<procedure>";
    if (value && typeof value === "object" && typeof value.sym === "string") {
      return value.sym;
    }
    if (isPair(value)) return writePair(value);
    if (isContainer(value)) return `#(${value.map(write).join(" ")})`;
    if (value && typeof value === "object" && (value as any).__call__) {
      return "#<procedure>";
    }
    return String(value);
  };

  return write(value);
}

const WRITTEN_ESCAPES: Record<string, string> = {
  '"': '\\"',
  "\\": "\\\\",
  "\t": "\\t",
  "\n": "\\n",
  "\r": "\\r",
};

// As R7RS write does, so that what is shown can be typed in again
function writeString(value: string): string {
  const escaped = value.replace(
    /["\\\x00-\x1f\x7f]/g,
    c => WRITTEN_ESCAPES[c] ?? `\\x${c.charCodeAt(0).toString(16)};`
  );
  return `"${escaped}"`;
}

/** The text of a program's value: nothing if it has none, and a symbol quoted, as in 'a. */
export function formatResultText(value: any): string | undefined {
  if (value === undefined) return undefined;
  const text = formatSchemeValue(value);
  return typeof value?.sym === "string" ? `'${text}` : text;
}

/**
 * A program's value as the result to send to the host. A host quotes a string,
 * but shows a `String` object, which survives being posted to it, as written.
 */
export function toResult(value: any): object | undefined {
  const text = formatResultText(value);
  return text === undefined ? undefined : new String(text);
}
