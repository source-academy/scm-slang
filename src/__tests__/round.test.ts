import { runInContext } from "../runner/schemeRunner";
import { formatSchemeValue } from "../utils/scheme-format";

async function run(code: string): Promise<string> {
  const result: any = await runInContext(code, undefined, { chapter: 3 });
  return formatSchemeValue(result.value);
}

// A half goes to the even neighbour, and everything else to the nearer one
const CASES: [string, string][] = [
  ["5/2", "2"],
  ["7/2", "4"],
  ["-5/2", "-2"],
  ["-7/2", "-4"],
  ["1/2", "0"],
  ["-1/2", "0"],
  ["2/3", "1"],
  ["-2/3", "-1"],
  ["1/3", "0"],
  ["-4/3", "-1"],
  ["-5/3", "-2"],
  ["7", "7"],
];

test.each(CASES)("(round %s)", async (x, expected) => {
  expect(await run(`(round ${x})`)).toBe(expected);
});

test.each([
  [2.5, 2],
  [3.5, 4],
  [-2.5, -2],
  [-3.5, -4],
  [0.5, 0],
  [1.5, 2],
  [-1.5, -2],
  [2.4, 2],
  [-2.6, -3],
  [0.49999999999999994, 0],
  [4503599627370495.5, 4503599627370496],
])("(round %d) is %d, and stays inexact", async (x, expected) => {
  expect(await run(`(= (round ${x}) ${expected})`)).toBe("#t");
  expect(await run(`(exact? (round ${x}))`)).toBe("#f");
});

test.each(["+inf.0", "-inf.0", "+nan.0"])("(round %s) is itself", async x => {
  expect(await run(`(round ${x})`)).toBe(await run(x));
});

// Every quotient of these, against the same done in floating point
test.each(["floor", "ceiling", "truncate"])(
  "(%s n/d) for positive and negative fractions",
  async name => {
    const round = {
      floor: Math.floor,
      ceiling: Math.ceil,
      truncate: Math.trunc,
    }[name as "floor" | "ceiling" | "truncate"];
    for (let n = -12; n <= 12; n++) {
      for (const d of [2, 3, 4, 7]) {
        expect(await run(`(${name} ${n}/${d})`)).toBe(String(round(n / d) + 0));
      }
    }
  }
);
