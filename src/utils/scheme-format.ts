import { SchemeChar } from "../stdlib/char";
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

// ancestors holds the pairs being written, so that a circular list ends in "..."
function formatPair(
  pair: any,
  ancestors: Set<unknown>,
  formatValue: (value: any) => string
): string {
  const parts: string[] = [];
  const chain: unknown[] = [];
  let current = pair;

  while (isPair(current) && !ancestors.has(current)) {
    ancestors.add(current);
    chain.push(current);
    parts.push(formatValue(current[0]));
    current = current[1];
  }
  chain.forEach(link => ancestors.delete(link));

  if (isPair(current)) {
    return `(${[...parts, "..."].join(" ")})`;
  }

  if (current === null) {
    return `(${parts.join(" ")})`;
  }

  return `(${parts.join(" ")} . ${formatValue(current)})`;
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

export function formatSchemeValue(
  value: any,
  options: FormatOptions = {},
  ancestors: Set<unknown> = new Set()
): string {
  const quoteStrings = options.quoteStrings ?? true;

  if (value === undefined) return "undefined";
  if (value === null) return "()";
  // The number's own text: converting it to a JavaScript number first would lose exactness
  if (isSchemeNumber(value)) return value.toString();
  if (typeof value === "boolean") return value ? "#t" : "#f";
  if (value instanceof SchemeChar) {
    return quoteStrings ? value.write() : value.value;
  }
  if (typeof value === "string") {
    return quoteStrings ? writeString(value) : value;
  }
  if (typeof value === "number") return String(value);
  if (typeof value === "function") return "#<procedure>";
  if (value && typeof value === "object" && typeof value.sym === "string") {
    return value.sym;
  }
  if (isPair(value)) {
    return formatPair(value, ancestors, v =>
      formatSchemeValue(v, options, ancestors)
    );
  }
  if (Array.isArray(value)) {
    if (ancestors.has(value)) return "...";
    ancestors.add(value);
    const elements = value
      .map(v => formatSchemeValue(v, options, ancestors))
      .join(" ");
    ancestors.delete(value);
    return `#(${elements})`;
  }
  if (value && typeof value === "object" && (value as any).__call__) {
    return "#<procedure>";
  }
  return String(value);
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
