/** UIReload has the styles of all its components in one file. This leaves out those of components that no script of the site can show. */
import postcss from "postcss";

/** The component a class belongs to, such as `uir-tile` for `uir-tile__body--flat`. */
const componentOf = (name) => name.split(/__|--/)[0];
/** What is in brackets is not looked at: in `:not(.uir-chart)` the class is one that must be missing. */
const withoutBrackets = (selector) => {
  let [depth, out] = [0, ""];
  for (const letter of selector) {
    if (letter === "(") depth++;
    if (depth === 0) out += letter;
    if (letter === ")") depth--;
  }
  return out;
};

export function dropUnusedStyles(css, scripts) {
  const used = new Set([...scripts.matchAll(/uir-[a-z0-9]+(?:-[a-z0-9]+)*/g)].map(([name]) => name));
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (rule.parent.type === "atrule" && /keyframes$/.test(rule.parent.name)) return;
    const kept = rule.selectors.filter((selector) => [...withoutBrackets(selector).matchAll(/\.(uir-[\w-]+)/g)].every(([, name]) => used.has(componentOf(name))));
    if (kept.length === 0) rule.remove();
    else if (kept.length < rule.selectors.length) rule.selectors = kept;
  });
  // Names of layers alone stay: they set the order.
  root.walkAtRules((rule) => { if (rule.nodes?.length === 0) rule.remove(); });
  return root.toString();
}
