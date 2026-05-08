/**
 * Static scan for user-visible strings not passed through t(...).
 *
 * Repository root:
 *   npx ts-node -P scripts/tsconfig.i18n.json scripts/find-hardcoded-i18n.ts
 * From frontend (uses repo script + local node_modules):
 *   npm run i18n:find-hardcoded
 *
 * Exit code 1 when violations > 0 (CI-friendly).
 */

import * as fs from "node:fs";
import * as path from "node:path";
import * as ts from "typescript";

function hasNextConfig(dir: string): boolean {
  return (
    fs.existsSync(path.join(dir, "next.config.ts")) ||
    fs.existsSync(path.join(dir, "next.config.js")) ||
    fs.existsSync(path.join(dir, "next.config.mjs"))
  );
}

/** Resolves .../frontend whether this file lives in frontend/scripts or repo/scripts. */
function resolveFrontendRoot(): string {
  const parent = path.resolve(__dirname, "..");
  const sibling = path.resolve(__dirname, "..", "frontend");
  if (hasNextConfig(parent)) return parent;
  if (hasNextConfig(sibling)) return sibling;
  return parent;
}

const FRONTEND_ROOT = resolveFrontendRoot();
const SRC_ROOT = path.join(FRONTEND_ROOT, "src");

const SKIP_DIRS = new Set([
  "node_modules",
  ".next",
  "dist",
  "build",
  "coverage",
  "__tests__",
  "__mocks__",
]);

const SKIP_FILE_SUBSTRINGS = [
  ".test.ts",
  ".test.tsx",
  ".spec.ts",
  ".spec.tsx",
  ".stories.ts",
  ".stories.tsx",
  ".config.ts",
  ".config.tsx",
  "next.config",
  "postcss.config",
  "eslint.config",
  "tailwind.config",
];

/** Props whose string values are usually user-visible (allowlist). */
const UI_STRING_PROPS = new Set([
  "placeholder",
  "title",
  "alt",
  "label",
  "description",
  "aria-label",
  "aria-description",
  "aria-placeholder",
  "aria-roledescription",
]);

/** Props to never flag (styling / technical). */
const SKIP_PROPS = new Set([
  "className",
  "class",
  "style",
  "key",
  "id",
  "htmlFor",
  "name",
  "type",
  "rel",
  "target",
  "role",
  "tabIndex",
  "src",
  "href",
  "width",
  "height",
  "sizes",
  "fill",
  "stroke",
  "viewBox",
  "xmlns",
  "d", // SVG path
  "clipPath",
  "strokeWidth",
  "strokeLinecap",
  "strokeLinejoin",
  "dangerouslySetInnerHTML",
  "nonce",
  "crossOrigin",
  "fetchPriority",
  "decoding",
  "loading",
  "pattern",
  "inputMode",
  "autoComplete",
  "formAction",
  "content",
  "httpEquiv",
  "charSet",
]);

const DIALOG_CALLEES = new Set(["confirm", "alert", "prompt"]);

type ViolationType = "jsx-text" | "jsx-attr" | "template-ui" | "dialog";

export type HardcodedI18nReportItem = {
  file: string;
  line: number;
  type: ViolationType;
  value: string;
  suggestion: string;
  module: string;
};

function isProbablyConstantIdentifier(s: string): boolean {
  const t = s.trim();
  return /^[A-Z][A-Z0-9_]*$/.test(t) && t.length >= 3;
}

function shouldIgnoreStringValue(raw: string): boolean {
  const t = raw.trim();
  if (t.length === 0) return true;
  if (t.length === 1 && !/[a-zA-ZÀ-ÿ]/.test(t)) return true;
  if (isProbablyConstantIdentifier(t)) return true;
  if (/^https?:\/\//i.test(t)) return true;
  if (/^mailto:/i.test(t)) return true;
  if (/^\/[a-zA-Z0-9\-_/]*$/.test(t) && !/\s/.test(t)) return true;
  if (/^#[0-9a-fA-F]{3,8}$/.test(t)) return true;
  if (/^[\d.,:%\-+]+$/.test(t)) return true;
  if (/^@[a-z0-9\-/]+$/.test(t)) return true;
  if (/^(true|false|null|undefined)$/i.test(t)) return true;
  if (/^data:[a-z/]+;base64,/i.test(t)) return true;
  return false;
}

function shouldIgnoreJsxText(raw: string): boolean {
  const t = raw.replace(/\s+/g, " ").trim();
  if (t.length === 0) return true;
  if (/^[\s\-–—·•,.:;!?()[\]{}]+$/.test(t)) return true;
  return shouldIgnoreStringValue(t);
}

function relativeFromFrontend(file: string): string {
  return path.relative(FRONTEND_ROOT, file).split(path.sep).join("/");
}

function lineOf(sf: ts.SourceFile, pos: number): number {
  return sf.getLineAndCharacterOfPosition(pos).line + 1;
}

function buildParentMap(root: ts.Node): Map<ts.Node, ts.Node | undefined> {
  const map = new Map<ts.Node, ts.Node | undefined>();
  function walk(n: ts.Node, p: ts.Node | undefined) {
    map.set(n, p);
    ts.forEachChild(n, (c) => walk(c, n));
  }
  walk(root, undefined);
  return map;
}

function isTCallExpression(node: ts.Node): boolean {
  if (!ts.isCallExpression(node)) return false;
  const e = node.expression;
  return (ts.isIdentifier(e) && e.text === "t") || (ts.isPropertyAccessExpression(e) && e.name.text === "t");
}

function isUnderTCall(node: ts.Node, parents: Map<ts.Node, ts.Node | undefined>): boolean {
  let current: ts.Node | undefined = parents.get(node);
  while (current) {
    if (ts.isCallExpression(current) && isTCallExpression(current)) return true;
    current = parents.get(current);
  }
  return false;
}

function isImportSpecifierContext(node: ts.Node, parents: Map<ts.Node, ts.Node | undefined>): boolean {
  let current: ts.Node | undefined = node;
  while (current) {
    if (ts.isImportDeclaration(current) || ts.isExportDeclaration(current)) return true;
    current = parents.get(current);
  }
  return false;
}

function getJsxAttrName(attr: ts.JsxAttribute): string {
  if (ts.isIdentifier(attr.name)) return attr.name.text;
  if (ts.isStringLiteral(attr.name)) return attr.name.text;
  return attr.name.getText();
}

function suggestModuleKey(relPath: string): string {
  const norm = relPath.replace(/^src\//, "");
  if (norm.startsWith("app/")) {
    const rest = norm.slice("app/".length).replace(/\/page\.tsx$/, "").replace(/\/layout\.tsx$/, "");
    const segments = rest
      .split("/")
      .filter((s) => !s.startsWith("(") && !s.endsWith(")"))
      .filter(Boolean);
    if (segments[0] === "admin" && segments[1]) {
      return `admin.${segments[1].replace(/-/g, "")}Page`;
    }
    if (segments.length >= 1) {
      return segments.join(".");
    }
  }
  if (norm.startsWith("components/")) {
    return `components.${norm.split("/").slice(1, 3).join(".")}`;
  }
  return norm.replace(/\//g, ".").replace(/\.tsx?$/, "");
}

function slugSuggestion(text: string): string {
  return (
    text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 48) || "label"
  );
}

function makeSuggestion(mod: string, text: string): string {
  const slug = slugSuggestion(text);
  return `t("${mod}.${slug}")`;
}

function shouldSkipFile(absPath: string): boolean {
  const rel = path.relative(SRC_ROOT, absPath).split(path.sep).join("/");
  if (rel.startsWith("lib/i18n/dictionaries/") || rel.includes("/dictionaries/")) return true;
  if (SKIP_FILE_SUBSTRINGS.some((s) => absPath.includes(s))) return true;
  if (rel.includes("/api/") && rel.endsWith("/route.ts")) return true;
  return false;
}

function* walkSrcFiles(dir: string): Generator<string> {
  if (!fs.existsSync(dir)) return;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (SKIP_DIRS.has(ent.name)) continue;
      yield* walkSrcFiles(full);
    } else if (/\.(tsx|ts)$/.test(ent.name) && !ent.name.endsWith(".d.ts")) {
      yield full;
    }
  }
}

function analyzeFile(absPath: string): HardcodedI18nReportItem[] {
  const relFile = path.join("frontend", relativeFromFrontend(absPath)).split(path.sep).join("/");
  const mod = suggestModuleKey(relativeFromFrontend(absPath));
  const text = fs.readFileSync(absPath, "utf8");
  const sf = ts.createSourceFile(
    absPath,
    text,
    ts.ScriptTarget.Latest,
    true,
    absPath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const parents = buildParentMap(sf);
  const out: HardcodedI18nReportItem[] = [];

  function report(pos: number, type: ViolationType, value: string) {
    if (shouldIgnoreStringValue(value) && type !== "jsx-text") return;
    if (type === "jsx-text" && shouldIgnoreJsxText(value)) return;
    const line = lineOf(sf, pos);
    out.push({
      file: relFile,
      line,
      type,
      value: value.length > 200 ? `${value.slice(0, 197)}...` : value,
      suggestion: makeSuggestion(mod, value),
      module: mod,
    });
  }

  function visit(node: ts.Node) {
    if (ts.isJsxText(node)) {
      const raw = node.getText(sf);
      if (!shouldIgnoreJsxText(raw)) {
        report(node.getStart(sf), "jsx-text", raw.trim());
      }
      return;
    }

    if (ts.isJsxAttribute(node)) {
      const prop = getJsxAttrName(node);
      if (!SKIP_PROPS.has(prop) && UI_STRING_PROPS.has(prop)) {
        const init = node.initializer;
        if (init) {
          if (ts.isStringLiteral(init)) {
            if (!isUnderTCall(init, parents) && !shouldIgnoreStringValue(init.text)) {
              report(init.getStart(sf), "jsx-attr", init.text);
            }
          } else if (ts.isJsxExpression(init) && init.expression) {
            const ex = init.expression;
            if (ts.isStringLiteral(ex) && !isUnderTCall(ex, parents) && !shouldIgnoreStringValue(ex.text)) {
              report(ex.getStart(sf), "jsx-attr", ex.text);
            } else if (ts.isNoSubstitutionTemplateLiteral(ex) && !isUnderTCall(ex, parents)) {
              const v = ex.text.trim();
              if (v && !shouldIgnoreStringValue(v)) {
                report(ex.getStart(sf), "template-ui", ex.text);
              }
            } else if (ts.isTemplateExpression(ex) && !isUnderTCall(ex, parents)) {
              const staticChunks = ex.head.text + ex.templateSpans.map((s) => s.literal.text).join("");
              const condensed = staticChunks.replace(/\s+/g, " ").trim();
              if (condensed.length > 0 && !shouldIgnoreStringValue(condensed)) {
                report(ex.getStart(sf), "template-ui", ex.getText(sf).slice(0, 160));
              }
            }
          }
        }
      }
      ts.forEachChild(node, visit);
      return;
    }

    if (ts.isCallExpression(node)) {
      let calleeName: string | undefined;
      if (ts.isIdentifier(node.expression)) calleeName = node.expression.text;
      else if (ts.isPropertyAccessExpression(node.expression) && ts.isIdentifier(node.expression.name)) {
        calleeName = node.expression.name.text;
      }
      if (calleeName && DIALOG_CALLEES.has(calleeName)) {
        const arg0 = node.arguments[0];
        if (arg0 && !isTCallExpression(arg0)) {
          if (ts.isStringLiteral(arg0) && !isUnderTCall(arg0, parents)) {
            report(arg0.getStart(sf), "dialog", arg0.text);
          } else if (ts.isNoSubstitutionTemplateLiteral(arg0) && !isUnderTCall(arg0, parents)) {
            report(arg0.getStart(sf), "dialog", arg0.text);
          } else if (ts.isTemplateExpression(arg0) && !isUnderTCall(arg0, parents)) {
            report(arg0.getStart(sf), "dialog", arg0.getText(sf).slice(0, 160));
          }
        }
      }
      ts.forEachChild(node, visit);
      return;
    }

    ts.forEachChild(node, visit);
  }

  visit(sf);
  return out;
}

function main() {
  if (!fs.existsSync(SRC_ROOT)) {
    console.error(
      JSON.stringify(
        {
          error: "Could not find frontend/src",
          resolvedFrontendRoot: FRONTEND_ROOT,
          hint: "Run from repo root or ensure frontend/ exists next to scripts/",
        },
        null,
        2,
      ),
    );
    process.exit(2);
  }

  const all: HardcodedI18nReportItem[] = [];
  for (const f of walkSrcFiles(SRC_ROOT)) {
    if (shouldSkipFile(f)) continue;
    all.push(...analyzeFile(f));
  }

  const byModule = new Map<string, HardcodedI18nReportItem[]>();
  for (const v of all) {
    const list = byModule.get(v.module) ?? [];
    list.push(v);
    byModule.set(v.module, list);
  }

  const grouped = Object.fromEntries([...byModule.entries()].sort((a, b) => a[0].localeCompare(b[0])));

  const payload = {
    totalViolations: all.length,
    byModuleCounts: Object.fromEntries(
      [...byModule.entries()].map(([k, v]) => [k, v.length]).sort((a, b) => a[0].localeCompare(b[0])),
    ),
    groupedByModule: grouped,
    violations: all.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line),
  };

  console.log(JSON.stringify(payload, null, 2));

  if (all.length > 0) {
    process.exitCode = 1;
  }
}

main();
