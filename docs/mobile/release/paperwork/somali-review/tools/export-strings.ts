// Exports every Somali UI string in packages/i18n and literals in mobile/.
// Usage: see ../../README.md (Regenerating).
import ts from "typescript";
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2];
const out = process.argv[3];
const rel = (p: string) => path.relative(root, p);

// ---------- 1. i18n leaves via AST ----------
type Leaf = {
  key: string;
  value: string;
  file: string;
  line: number;
  review: boolean;
};
const i18nFiles = [
  "packages/i18n/src/index.ts",
  "packages/i18n/src/records.ts",
  "packages/i18n/src/quick-match.ts",
  "packages/i18n/src/moderation.ts",
  "packages/i18n/src/content/learn.so.ts",
  "packages/i18n/src/content/legal.so.ts",
  "packages/i18n/src/content/progression.so.ts",
  "packages/i18n/src/content/rated-play.so.ts",
  "packages/i18n/src/dates.ts",
];
// exported const name -> {node, sf, file, rootName}
const consts = new Map<
  string,
  { init: ts.Expression; sf: ts.SourceFile; file: string; stmt: ts.Node }
>();
const sources = new Map<string, ts.SourceFile>();
for (const f of i18nFiles) {
  const abs = path.join(root, f);
  const sf = ts.createSourceFile(
    abs,
    fs.readFileSync(abs, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  sources.set(f, sf);
  for (const st of sf.statements) {
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.initializer)
          consts.set(d.name.text, {
            init: d.initializer,
            sf,
            file: f,
            stmt: st,
          });
      }
    }
  }
}
// Module-level object exported from records/quick-match should keep namespace.
const nsOf: Record<string, string> = {
  "packages/i18n/src/records.ts": "records",
  "packages/i18n/src/quick-match.ts": "quick-match",
  "packages/i18n/src/moderation.ts": "moderation",
};

function hasReview(node: ts.Node, sf: ts.SourceFile): boolean {
  const text = sf.getFullText();
  const ranges = ts.getLeadingCommentRanges(text, node.getFullStart()) ?? [];
  return ranges.some((r) =>
    /TODO\(translation-review\)/.test(text.slice(r.pos, r.end)),
  );
}
function unwrap(e: ts.Expression): ts.Expression {
  while (
    ts.isAsExpression(e) ||
    ts.isSatisfiesExpression(e) ||
    ts.isParenthesizedExpression(e) ||
    ts.isTypeAssertionExpression(e)
  )
    e = e.expression;
  return e;
}
const leaves: Leaf[] = [];
function walk(
  e: ts.Expression,
  key: string,
  sf: ts.SourceFile,
  file: string,
  review: boolean,
  seen: Set<string>,
) {
  e = unwrap(e);
  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) {
    leaves.push({
      key,
      value: e.text,
      file,
      line: sf.getLineAndCharacterOfPosition(e.getStart()).line + 1,
      review,
    });
  } else if (ts.isTemplateExpression(e)) {
    leaves.push({
      key,
      value: e.getText(sf).slice(1, -1),
      file,
      line: sf.getLineAndCharacterOfPosition(e.getStart()).line + 1,
      review,
    });
  } else if (ts.isObjectLiteralExpression(e)) {
    for (const p of e.properties) {
      if (ts.isPropertyAssignment(p)) {
        const name =
          ts.isIdentifier(p.name) ||
          ts.isStringLiteral(p.name) ||
          ts.isNumericLiteral(p.name)
            ? p.name.text
            : p.name.getText(sf);
        walk(
          p.initializer,
          `${key}.${name}`,
          sf,
          file,
          review || hasReview(p, sf),
          seen,
        );
      } else if (ts.isShorthandPropertyAssignment(p)) {
        const c = consts.get(p.name.text);
        if (c && !seen.has(p.name.text))
          walk(
            c.init,
            `${key}.${p.name.text}`,
            c.sf,
            c.file,
            review || hasReview(c.stmt, c.sf),
            new Set([...seen, p.name.text]),
          );
      } else if (ts.isSpreadAssignment(p)) {
        const ex = unwrap(p.expression);
        if (ts.isIdentifier(ex)) {
          const c = consts.get(ex.text);
          if (c)
            walk(
              c.init,
              key,
              c.sf,
              c.file,
              review,
              new Set([...seen, ex.text]),
            );
        }
      }
    }
  } else if (ts.isArrayLiteralExpression(e)) {
    e.elements.forEach((el, i) =>
      walk(
        el as ts.Expression,
        `${key}[${i}]`,
        sf,
        file,
        review || hasReview(el, sf),
        seen,
      ),
    );
  } else if (ts.isIdentifier(e)) {
    const c = consts.get(e.text);
    if (c && !seen.has(e.text))
      walk(
        c.init,
        key,
        c.sf,
        c.file,
        review || hasReview(c.stmt, c.sf),
        new Set([...seen, e.text]),
      );
  } else if (ts.isPropertyAccessExpression(e)) {
    // e.g. reference to another const's member: resolve root ident + path
    const parts: string[] = [];
    let cur: ts.Expression = e;
    while (ts.isPropertyAccessExpression(cur)) {
      parts.unshift(cur.name.text);
      cur = cur.expression;
    }
    if (ts.isIdentifier(cur)) {
      const c = consts.get(cur.text);
      if (c) {
        let node: ts.Expression = unwrap(c.init);
        for (const part of parts) {
          if (!ts.isObjectLiteralExpression(node)) break;
          const p = node.properties.find(
            (q) => ts.isPropertyAssignment(q) && q.name.getText(c.sf) === part,
          ) as ts.PropertyAssignment | undefined;
          if (!p) break;
          node = unwrap(p.initializer);
        }
        walk(node, key, c.sf, c.file, review, new Set([...seen, cur.text]));
      }
    }
  }
}
// Roots: exported consts that are used as public entry points.
const roots: [string, string][] = [
  ["messages", "messages"],
  ["siteContent", "siteContent"],
  ["learnContentSo", "learnContentSo"],
  ["legalContentSo", "legalContentSo"],
];
for (const [k, file] of Object.entries(nsOf)) {
  const sf = sources.get(k)!;
  for (const st of sf.statements) {
    if (
      ts.isVariableStatement(st) &&
      st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      for (const d of st.declarationList.declarations)
        if (ts.isIdentifier(d.name))
          roots.push([d.name.text, `${file}:${d.name.text}`]);
    }
  }
}
for (const [name, label] of roots) {
  const c = consts.get(name)!;
  walk(c.init, label, c.sf, c.file, hasReview(c.stmt, c.sf), new Set([name]));
}
// dates.ts month names etc.
{
  const sf = sources.get("packages/i18n/src/dates.ts")!;
  sf.forEachChild(function visit(n): void {
    if (
      ts.isStringLiteral(n) &&
      /[a-z]{3,}/i.test(n.text) &&
      !ts.isImportDeclaration(n.parent)
    )
      leaves.push({
        key: `dates:${n.text}`,
        value: n.text,
        file: "packages/i18n/src/dates.ts",
        line: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1,
        review: false,
      });
    ts.forEachChild(n, visit);
  });
}

// ---------- 2. usage scan ----------
function listFiles(dir: string, exts: string[]): string[] {
  const res: string[] = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === "node_modules" || ent.name.startsWith(".")) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) res.push(...listFiles(p, exts));
    else if (
      exts.some((x) => ent.name.endsWith(x)) &&
      !/\.test\.|__tests__|\.spec\./.test(p)
    )
      res.push(p);
  }
  return res;
}
const mobileFiles = [
  ...listFiles(path.join(root, "mobile/app"), [".ts", ".tsx"]),
  ...listFiles(path.join(root, "mobile/src"), [".ts", ".tsx"]),
].filter((f) => !/fixtures\.ts$|devDragProbe/.test(f));
const webFiles = listFiles(path.join(root, "web/src"), [
  ".ts",
  ".svelte",
  ".js",
]);
const i18nInternal = [path.join(root, "packages/i18n/src/rated-label.ts")];

function stripComments(s: string) {
  return s
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}
const moduleAliases = new Map<string, Map<string, string>>();
function resolveLocal(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/"))
    base = path.join(root, "mobile/src", spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
  else if (spec.startsWith("$lib/"))
    base = path.join(root, "web/src/lib", spec.slice(5));
  else return null;
  for (const c of [
    base,
    base + ".ts",
    base + ".tsx",
    base + ".js",
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ])
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  return null;
}
function refsIn(file: string): string[] {
  const src = stripComments(fs.readFileSync(file, "utf8"));
  const alias = new Map<string, string>();
  const imp =
    /import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*"@shaxda\/i18n(?:\/([\w-]+))?"/g;
  let m: RegExpExecArray | null;
  while ((m = imp.exec(src))) {
    const sub = m[2];
    for (const part of m[1].split(",")) {
      const [orig, as] = part.trim().split(/\s+as\s+/);
      if (!orig) continue;
      const local = (as ?? orig).trim();
      if (!sub) alias.set(local, orig.trim());
      else if (
        sub === "records" ||
        sub === "quick-match" ||
        sub === "moderation"
      )
        alias.set(local, `${sub}:${orig.trim()}`);
      else if (sub === "rated-label") alias.set(local, "__ratedLabel");
    }
  }
  if (/from "\.\/index"/.test(src)) alias.set("messages", "messages");
  const limp = /import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*"([^"]+)"/g;
  while ((m = limp.exec(src))) {
    const target = resolveLocal(file, m[2]);
    const ma = target && moduleAliases.get(target);
    if (!ma) continue;
    for (const part of m[1].split(",")) {
      const [orig, as] = part.trim().split(/\s+as\s+/);
      if (orig && ma.has(orig.trim()))
        alias.set((as ?? orig).trim(), ma.get(orig.trim())!);
    }
  }
  // svelte web pages often do `const copy = messages.so.x`
  const chain = (s: string) =>
    s
      .replace(/\?\./g, ".")
      .replace(/\[(\d+)\]/g, "[$1]")
      .replace(/\["([^"]+)"\]/g, ".$1");
  for (let pass = 0; pass < 4; pass++) {
    const names = [...alias.keys()]
      .filter((n) => n !== "__ratedLabel" && alias.get(n) !== "__ratedLabel")
      .map((n) => n.replace(/\$/g, "\\$"));
    if (!names.length) break;
    const decl = new RegExp(
      `(?:const|let|var|\\$:)\\s+([\\w$]+)\\s*=\\s*(${names.join("|")})((?:\\??\\.[\\w$]+|\\[\\d+\\])*)\\s*(?:;|\\n|as\\b|\\)|,)`,
      "g",
    );
    while ((m = decl.exec(src)))
      if (!alias.has(m[1])) alias.set(m[1], alias.get(m[2])! + chain(m[3]));
    const destr = new RegExp(
      `(?:const|let)\\s*\\{([^}]*)\\}\\s*=\\s*(${names.join("|")})((?:\\??\\.[\\w$]+)*)`,
      "g",
    );
    while ((m = destr.exec(src))) {
      for (const part of m[1].split(",")) {
        const [k, v] = part.split(":").map((x) => x?.trim());
        if (!k) continue;
        const local = (v ?? k).split("=")[0].trim();
        if (!alias.has(local))
          alias.set(local, alias.get(m[2])! + chain(m[3]) + "." + k);
      }
    }
  }
  const refs: string[] = [];
  const skip = new Set<number>();
  {
    const names = [...alias.keys()]
      .filter((n) => alias.get(n) !== "__ratedLabel")
      .map((n) => n.replace(/\$/g, "\\$"));
    if (names.length) {
      const rhs = new RegExp(
        `(?:const|let|var|\\$:)\\s+(?:[\\w$]+|\\{[^}]*\\})\\s*=\\s*(${names.join("|")})((?:\\??\\.[\\w$]+|\\[\\d+\\])*)\\s*(?:;|\\n|as\\b|\\)|,)`,
        "g",
      );
      let mm: RegExpExecArray | null;
      while ((mm = rhs.exec(src)))
        skip.add(mm.index + mm[0].indexOf(mm[1], mm[0].indexOf("=")));
    }
  }
  for (const [local, target] of alias) {
    if (target === "__ratedLabel") {
      if (new RegExp(`\\b${local}\\(`).test(src))
        refs.push("messages.so.ratedPlay");
      continue;
    }
    const re = new RegExp(
      `(?<![\\w$.])${local.replace(/\$/g, "\\$")}((?:\\??\\.[\\w$]+|\\[(?:\\d+|"[^"]+")\\])*)`,
      "g",
    );
    while ((m = re.exec(src))) {
      if (skip.has(m.index)) continue;
      if (!m[1] && src[m.index + m[0].length] !== "[") continue; // bare alias use
      if (
        /^\.(find|filter|map|some|every|forEach|flatMap|includes|indexOf|length)$/.test(
          m[1].match(/\.[\w$]+$/)?.[0] ?? "",
        )
      ) {
        refs.push(target + chain(m[1]).replace(/\.[\w$]+$/, ""));
        continue;
      }
      const full = target + chain(m[1]);
      // dynamic index after the chain -> subtree reference (prefix)
      refs.push(full);
    }
  }
  moduleAliases.set(file, alias);
  return refs;
}
function normKey(k: string) {
  return k.replace(/^records:/, "records:").replace(/\[(\d+)\]/g, ".$1");
}
const leafKeys = leaves.map((l) => normKey(l.key));
function matchLeaves(ref: string): number[] {
  const r = normKey(ref);
  const parts = r.split(/[.:]/).length;
  if (!r.includes(":") && parts < (/^(learn|legal)ContentSo/.test(r) ? 2 : 3))
    return []; // too broad
  if (process.env.DEBUG_BROAD) {
    const n = leafKeys.filter((k) => k === r || k.startsWith(r + ".")).length;
    if (n > 15) console.error("BROAD", n, r, process.env.CUR);
  }
  const idx: number[] = [];
  leafKeys.forEach((k, i) => {
    if (k === r || k.startsWith(r + ".")) idx.push(i);
  });
  return idx;
}
const usedBy = new Map<number, Set<string>>();
const webUse = new Set<number>();
for (let pass = 0; pass < 3; pass++)
  for (const f of [...mobileFiles, ...webFiles]) refsIn(f);
for (const f of [...mobileFiles, ...i18nInternal]) {
  process.env.CUR = rel(f);
  for (const r of refsIn(f))
    for (const i of matchLeaves(r)) {
      if (!usedBy.has(i)) usedBy.set(i, new Set());
      usedBy.get(i)!.add(rel(f));
    }
}
process.env.DEBUG_BROAD = "";
for (const f of webFiles)
  for (const r of refsIn(f)) for (const i of matchLeaves(r)) webUse.add(i);

// ---------- 3. import graph mobile -> routes ----------
const importsOf = new Map<string, string[]>();
function resolveImport(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/"))
    base = path.join(root, "mobile/src", spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
  else return null;
  for (const c of [
    base,
    base + ".ts",
    base + ".tsx",
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ])
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  return null;
}
for (const f of mobileFiles) {
  const src = fs.readFileSync(f, "utf8");
  const specs = [...src.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)].map(
    (x) => x[1],
  );
  importsOf.set(
    f,
    specs.map((s) => resolveImport(f, s)).filter((x): x is string => !!x),
  );
}
const routes = mobileFiles.filter((f) => f.includes("/mobile/app/"));
const routesOf = new Map<string, Set<string>>();
for (const r of routes) {
  const stack = [r];
  const seen = new Set<string>();
  while (stack.length) {
    const f = stack.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    if (!routesOf.has(f)) routesOf.set(f, new Set());
    routesOf.get(f)!.add(
      rel(r)
        .replace("mobile/app/", "")
        .replace(/\.tsx?$/, ""),
    );
    for (const d of importsOf.get(f) ?? []) stack.push(d);
  }
}

// ---------- 4. mobile literals ----------
type Lit = { value: string; file: string; line: number; ctx: string };
const lits: Lit[] = [];
const skipAttrs = new Set([
  "testID",
  "style",
  "className",
  "key",
  "name",
  "href",
  "accessibilityRole",
  "pointerEvents",
  "keyboardType",
  "autoCapitalize",
  "autoComplete",
  "textContentType",
  "resizeMode",
  "source",
  "returnKeyType",
  "importantForAccessibility",
  "nativeID",
  "mode",
  "variant",
  "tone",
  "size",
  "kind",
  "icon",
  "id",
  "color",
  "fill",
  "stroke",
  "fontFamily",
]);
for (const f of mobileFiles) {
  const sf = ts.createSourceFile(
    f,
    fs.readFileSync(f, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    f.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const visit = (n: ts.Node): void => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return;
    if (
      ts.isCallExpression(n) &&
      ts.isIdentifier(n.expression) &&
      n.expression.text === "require"
    )
      return;
    let value: string | null = null;
    let ctx = "";
    if (ts.isJsxText(n)) {
      const t = n.getText(sf).replace(/\s+/g, " ").trim();
      if (t) {
        value = t;
        ctx = "JSX text";
      }
    } else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      value = n.text;
    } else if (ts.isTemplateExpression(n)) {
      value = n.getText(sf).slice(1, -1);
    }
    if (value !== null) {
      const p = n.parent;
      if (
        ts.isJsxAttribute(p) ||
        (p && ts.isJsxExpression(p) && ts.isJsxAttribute(p.parent))
      ) {
        const attr = (
          ts.isJsxAttribute(p) ? p : (p.parent as ts.JsxAttribute)
        ).name.getText(sf);
        if (skipAttrs.has(attr)) value = null;
        else ctx = `prop ${attr}`;
      } else if (p && ts.isPropertyAssignment(p) && p.initializer === n) {
        ctx ||= `field ${p.name.getText(sf)}`;
      } else if (
        p &&
        (ts.isBinaryExpression(p) ||
          ts.isCaseClause(p) ||
          ts.isElementAccessExpression(p) ||
          ts.isLiteralTypeNode(p) ||
          ts.isPropertyAssignment(p))
      ) {
        if (!ctx) value = null; // comparisons, case labels, keys, types
      }
    }
    if (
      (value !== null &&
        /\p{L}{2,}/u.test(value) &&
        !/^[\w.\-/:#@?=&%+]+$/.test(value) &&
        !/^(?:[\w-]+\s)*[\w-]+$/.test(value)) ||
      (value !== null &&
        ctx &&
        /\p{L}{3,}/u.test(value) &&
        !/^[a-z][\w.\-/]*$/.test(value) &&
        /\s|[A-Z]/.test(value))
    ) {
      if (!/^\s*(?:rgba?|#|M\s?\d|translate|\d)/.test(value!))
        lits.push({
          value: value!,
          file: rel(f),
          line: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1,
          ctx: ctx || ts.SyntaxKind[n.parent.kind],
        });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}

fs.writeFileSync(
  out,
  JSON.stringify(
    {
      leaves: leaves.map((l, i) => ({
        ...l,
        mobileFiles: [...(usedBy.get(i) ?? [])],
        web: webUse.has(i),
      })),
      lits,
      routesOf: Object.fromEntries(
        [...routesOf].map(([k, v]) => [rel(k), [...v]]),
      ),
    },
    null,
    1,
  ),
);
console.log(
  "leaves",
  leaves.length,
  "used by app",
  usedBy.size,
  "web",
  webUse.size,
  "lits",
  lits.length,
);
