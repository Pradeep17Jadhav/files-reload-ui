/** What a tool page says below its tool, for people and for search engines. Each is `guide.ts` in the folder of its tool, and only its own page loads it. */
export interface Guide {
  /** For the browser tab and for search results. Begins with the name of the tool, and has at most 46 letters, since the name of the site comes after it. */
  title: string;
  /** For search results, which cut off what is longer than 160 letters. What it does, in the words that people search for. */
  description: string;
  /** The heading above the steps, in the words that people search for. */
  how: string;
  /** Three or four, one sentence or two each. */
  steps: readonly string[];
  /** Formats and limits, as a name and its value. */
  facts: readonly (readonly [name: string, value: string])[];
  /** Six to eight questions with their answers. Each has to be true for the code, and about this tool.
   * The first sentence of an answer is the answer. One to three more say what else helps: an example, a limit, the next step. */
  questions: readonly (readonly [ask: string, answer: string])[];
  /** Ids of three or four tools that people need before or after this one. */
  related: readonly string[];
}
