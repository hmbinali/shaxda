import path from "node:path";
import expo from "eslint-config-expo/flat.js";
import repo from "../eslint.config.js";

const mobile = import.meta.dirname;
const allowedPackage = /^@shaxda\/(?:game-engine|ai|board|shared|i18n)(?:\/|$)/;
const webAlias = /^(?:\$lib|\$components|\$utils|[@$~]?web)(?:\/|$)/;

const workspaceImports = {
  meta: {
    type: "problem",
    messages: { boundary: "Use mobile code or an approved @shaxda package." },
  },
  create(context) {
    function check(node) {
      const specifier =
        node?.type === "TemplateLiteral" && !node.expressions.length
          ? node.quasis[0].value.cooked
          : node?.value;
      if (typeof specifier !== "string") return;
      // The ESLint tooling itself inherits the repository config.
      if (
        context.filename === import.meta.filename &&
        specifier === "../eslint.config.js"
      )
        return;
      let blocked =
        webAlias.test(specifier) ||
        /(?:^|\/)web\/src(?:\/|$)/.test(path.posix.normalize(specifier)) ||
        (specifier.startsWith("@shaxda/") &&
          !allowedPackage.test(path.posix.normalize(specifier)));
      if (
        specifier.startsWith(".") ||
        specifier.startsWith("/") ||
        specifier.startsWith("@/")
      ) {
        const target = specifier.startsWith("@/")
          ? path.resolve(mobile, "src", specifier.slice(2))
          : path.resolve(path.dirname(context.filename), specifier);
        blocked ||= !target.startsWith(mobile + path.sep);
      }
      if (blocked) context.report({ node, messageId: "boundary" });
    }
    return {
      ImportDeclaration: (n) => check(n.source),
      ExportNamedDeclaration: (n) => check(n.source),
      ExportAllDeclaration: (n) => check(n.source),
      ImportExpression: (n) => check(n.source),
      TSImportType: (n) => check(n.source ?? n.argument),
      TSExternalModuleReference: (n) => check(n.expression),
      "CallExpression[callee.name='require']": (n) => check(n.arguments[0]),
    };
  },
};

export default [
  ...repo,
  ...expo,
  { ignores: [".expo/**", "ios/**", "android/**", "expo-env.d.ts"] },
  {
    files: ["**/*.{js,jsx,cjs,mjs,ts,tsx,cts,mts}"],
    plugins: { mobile: { rules: { "workspace-imports": workspaceImports } } },
    rules: {
      "mobile/workspace-imports": "error",
      "@typescript-eslint/no-require-imports": ["error", { allow: [] }],
    },
  },
];
