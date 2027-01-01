/** What a tool page says below its tool, for people and for search engines. Each is `guide.ts` in the folder of its tool, and only its own page loads it. */
export interface Guide {
  /** For the browser tab and for search results. Begins with the name of the tool, and has at most 46 letters, since the name of the site comes after it. */
  title: string;
  /** The heading above the steps, in the words that people search for. */
  how: string;
  /** Three or four, one sentence or two each. */
  steps: readonly string[];
  /** Formats and limits, as a name and its value. */
  facts: readonly (readonly [name: string, value: string])[];
  /** Three to five questions with their answers. Each has to be true for the code, and about this tool. */
  questions: readonly (readonly [ask: string, answer: string])[];
  /** Ids of three or four tools that people need before or after this one. */
  related: readonly string[];
}
