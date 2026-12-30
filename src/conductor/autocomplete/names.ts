/**
 * The names that a program declares, read tolerantly: the text in the editor usually does not
 * parse while it is being typed, so this only needs the parentheses, as far as they go.
 */

type Atom = { from: number; to: number; text: string };
type List = { from: number; to: number; items: Node[] };
type Node = Atom | List;

const TOKEN =
  /(\s+|;[^\n]*|#\|[\s\S]*?(?:\|#|$))|("[^"]*(?:"|$)|\|[^|]*(?:\||$))|([()[\]])|('|`|,@|,|#;|#(?=[([]))|([^\s()[\];"|'`,]+)/g;

const isList = (node: Node): node is List => "items" in node;

function read(code: string): { root: List; names: Atom[] } {
  const root: List = { from: 0, to: code.length, items: [] };
  const names: Atom[] = [];
  const open: List[] = [root];
  for (const match of code.matchAll(TOKEN)) {
    const [token, , , paren, , atom] = match;
    const from = match.index!;
    const to = from + token.length;
    if (paren === "(" || paren === "[") {
      const list: List = { from, to: code.length, items: [] };
      open[open.length - 1].items.push(list);
      open.push(list);
    } else if (paren) {
      if (open.length > 1) open.pop()!.to = to;
    } else if (atom) {
      const node = { from, to, text: atom };
      open[open.length - 1].items.push(node);
      names.push(node);
    }
  }
  return { root, names };
}

export type Declaration = { name: string; isProcedure: boolean };

const textOf = (node: Node | undefined): string | undefined =>
  node && !isList(node) ? node.text : undefined;

const variables = (nodes: Node[]): Declaration[] =>
  nodes.flatMap(node => {
    const name = textOf(node);
    return name && name !== "." ? [{ name, isProcedure: false }] : [];
  });

/** What `(define name ...)` or `(define (name parameter ...) ...)` declares where it stands. */
function definedBy(node: Node): Declaration[] {
  if (!isList(node) || textOf(node.items[0]) !== "define") return [];
  const target = node.items[1];
  if (!target) return [];
  if (!isList(target)) return variables([target]);
  const name = textOf(target.items[0]);
  return name ? [{ name, isProcedure: true }] : [];
}

/** What a list declares for the code inside it. */
function declaredWithin({ items }: List): Declaration[] {
  const head = textOf(items[0]);
  const second = items[1];
  if (head === "lambda" && second) {
    return variables(isList(second) ? second.items : [second]);
  }
  if (head === "define" && second && isList(second)) {
    return variables(second.items.slice(1));
  }
  if (head === "let" || head === "let*" || head === "letrec") {
    const named = textOf(second);
    const bindings = named ? items[2] : second;
    const bound =
      bindings && isList(bindings)
        ? variables(
            bindings.items.flatMap(b => (isList(b) ? [b.items[0]] : []))
          )
        : [];
    return named ? [{ name: named, isProcedure: true }, ...bound] : bound;
  }
  return [];
}

/** The declarations that are visible at `offset`, those of the innermost scope first. */
export function declarationsAt(code: string, offset: number): Declaration[][] {
  const levels: Declaration[][] = [];
  let list: List | undefined = read(code).root;
  while (list) {
    levels.unshift([...declaredWithin(list), ...list.items.flatMap(definedBy)]);
    list = list.items
      .filter(isList)
      .find(item => item.from < offset && offset < item.to);
  }
  return levels;
}

/** The name that `offset` is on: not text of a string or a comment. */
export function nameAt(
  code: string,
  offset: number
): { name: string; from: number; to: number } | undefined {
  const atom = read(code).names.find(n => n.from <= offset && offset < n.to);
  return atom && { name: atom.text, from: atom.from, to: atom.to };
}
