// The characters that have names in R7RS
export const CHAR_NAMES = new Map<string, string>([
  ["alarm", "\x07"],
  ["backspace", "\b"],
  ["delete", "\x7f"],
  ["escape", "\x1b"],
  ["newline", "\n"],
  ["null", "\0"],
  ["return", "\r"],
  ["space", " "],
  ["tab", "\t"],
]);

const NAMES_OF_CHARS = new Map(
  [...CHAR_NAMES].map(([name, value]) => [value, name])
);

export class SchemeChar {
  // One object for each character, so that eq? and eqv? compare characters
  private static readonly cache = new Map<string, SchemeChar>();

  private constructor(readonly value: string) {}

  static of(value: string): SchemeChar {
    let char = SchemeChar.cache.get(value);
    if (!char) {
      char = new SchemeChar(value);
      SchemeChar.cache.set(value, char);
    }
    return char;
  }

  /** As R7RS write does, such as #\a and #\space. */
  write(): string {
    const name = NAMES_OF_CHARS.get(this.value);
    if (name) return `#\\${name}`;
    const code = this.value.codePointAt(0)!;
    return code < 32 ? `#\\x${code.toString(16)}` : `#\\${this.value}`;
  }

  toString(): string {
    return this.value;
  }
}
