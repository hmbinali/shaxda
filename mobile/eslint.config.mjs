import expo from "eslint-config-expo/flat.js";
import repo from "../eslint.config.js";

export default [
  ...repo,
  ...expo,
  { ignores: [".expo/**", "ios/**", "android/**", "expo-env.d.ts"] },
];
