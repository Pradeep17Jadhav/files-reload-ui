/** The languages that can be colored, with the endings of their files. The ids are those of highlight.js. */
export const LANGUAGES = {
  bash: { name: "Bash", files: "sh bash zsh" },
  c: { name: "C", files: "c h" },
  cpp: { name: "C++", files: "cpp cc cxx hpp hh" },
  csharp: { name: "C#", files: "cs" },
  css: { name: "CSS", files: "css" },
  dart: { name: "Dart", files: "dart" },
  go: { name: "Go", files: "go" },
  xml: { name: "HTML and XML", files: "html htm xml svg vue svelte xhtml plist" },
  ini: { name: "INI and TOML", files: "ini toml cfg conf properties env" },
  java: { name: "Java", files: "java" },
  javascript: { name: "JavaScript", files: "js jsx mjs cjs" },
  json: { name: "JSON", files: "json jsonc webmanifest" },
  kotlin: { name: "Kotlin", files: "kt kts" },
  markdown: { name: "Markdown", files: "md markdown" },
  php: { name: "PHP", files: "php" },
  powershell: { name: "PowerShell", files: "ps1 psm1" },
  python: { name: "Python", files: "py pyw" },
  ruby: { name: "Ruby", files: "rb" },
  rust: { name: "Rust", files: "rs" },
  scss: { name: "SCSS", files: "scss" },
  sql: { name: "SQL", files: "sql" },
  swift: { name: "Swift", files: "swift" },
  typescript: { name: "TypeScript", files: "ts tsx mts cts" },
  yaml: { name: "YAML", files: "yml yaml" },
} as const satisfies Record<string, { name: string; files: string }>;
export type CodeLanguage = keyof typeof LANGUAGES;

/** The language of a file by its name. `null` when that does not tell. */
export function languageOfFile(name: string): CodeLanguage | null {
  const ending = /\.([^.]+)$/.exec(name.toLowerCase())?.[1];
  return (ending && (Object.keys(LANGUAGES) as CodeLanguage[]).find((id) => LANGUAGES[id].files.split(" ").includes(ending))) || null;
}
