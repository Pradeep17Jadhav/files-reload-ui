/** The languages that can be read, by the codes of Tesseract. Each has a file of its own, which is only fetched when it is chosen. */
export const LANGUAGES = {
  eng: "English", ara: "Arabic", ben: "Bengali", chi_sim: "Chinese (simplified)", nld: "Dutch", fra: "French", deu: "German", guj: "Gujarati", hin: "Hindi",
  ind: "Indonesian", ita: "Italian", jpn: "Japanese", kan: "Kannada", kor: "Korean", mar: "Marathi", pol: "Polish", por: "Portuguese",
  rus: "Russian", spa: "Spanish", tam: "Tamil", tel: "Telugu", tur: "Turkish", ukr: "Ukrainian", vie: "Vietnamese",
} as const;
export type Language = keyof typeof LANGUAGES;
