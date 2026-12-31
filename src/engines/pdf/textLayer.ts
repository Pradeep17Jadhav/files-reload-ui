import {
  beginText, endText, PDFDocument, PDFHexString, setCharacterSqueeze, setFontAndSize, setTextMatrix, setTextRenderingMode, showText, TextRenderingMode,
  type PDFRef,
} from "@cantoo/pdf-lib";
import { radians } from "../../lib/geometry";
import type { ReadWord } from "../ocr/recognize";
import { loadPdf, name, savePdf, SeenPage } from "./document";

/** A font of 572 bytes whose letters are all empty, so that text can be selected but not seen. From Tesseract, Apache-2.0. */
const EMPTY_FONT = "AAEAAAAKAIAAAwAgT1MvMlbeyJQAAAEoAAAAYGNtYXAACgA0AAABkAAAAB5nbHlmFSJBJAAAAbgAAAAYaGVhZAt48WUAAACsAAAANmhoZWEMAgQCAAAA5AAAACRobXR4BAAAAAAAAYgAAAAIbG9jYQAMAAAAAAGwAAAABm1heHAABAAFAAABCAAAACBuYW1l8usW2gAAAdAAAABLcG9zdAABAAEAAAIcAAAAIAABAAAAAQAAsJRxEF8PPPUEBwgAAAAAAM+a/G4AAAAA1MOn8gAAAAAEAAgAAAAAEAACAAAAAAAAAAEAAAgA//8AAAQAAAAAAAQAAAEAAAAAAAAAAAAAAAAAAAACAAEAAAACAAQAAQAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAwAAAZAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAR09PRwBAAAAAAAAB//8AAAABAAGAAAAAAAAAAAAAAAAAAAABAAAAAAAABAAAAAAAAAIAAQAAAAAAFAADAAAAAAAUAAYACgAAAAAAAAAAAAAAAAAMAAAAAQAAAAAEAAgAAAMAADEhESEEAPwACAAAAAADACoAAAADAAAABQAWAAAAAQAAAAAABQALABYAAwABBAkABQAWAAAAVgBlAHIAcwBpAG8AbgAgADEALgAwVmVyc2lvbiAxLjAAAAEAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAA=";

/** Says that the number of each letter is its Unicode number, which is what copying and searching need. */
const TO_UNICODE = `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
1 beginbfrange
<0000> <FFFF> <0000>
endbfrange
endcmap
CMapName currentdict /CMap defineresource pop
end
end`;

function emptyFont({ context }: PDFDocument): PDFRef {
  const file = Uint8Array.from(atob(EMPTY_FONT), (letter) => letter.charCodeAt(0));
  const descriptor = context.obj({
    Type: "FontDescriptor", FontName: "GlyphLessFont", Flags: 5, FontBBox: [0, 0, 500, 1000], Ascent: 1000, CapHeight: 1000, Descent: -1, ItalicAngle: 0, StemV: 80,
    FontFile2: context.register(context.flateStream(file, { Length1: file.length })),
  });
  // Every letter is the same empty shape.
  const shapes = new Uint8Array(65536 * 2).map((_, i) => i % 2);
  const letters = context.obj({
    Type: "Font", Subtype: "CIDFontType2", BaseFont: "GlyphLessFont", DW: 500, FontDescriptor: context.register(descriptor),
    CIDSystemInfo: { Registry: PDFHexString.fromText("Adobe"), Ordering: PDFHexString.fromText("Identity"), Supplement: 0 },
    CIDToGIDMap: context.register(context.flateStream(shapes)),
  });
  return context.register(context.obj({
    Type: "Font", Subtype: "Type0", BaseFont: "GlyphLessFont", Encoding: "Identity-H",
    DescendantFonts: [context.register(letters)], ToUnicode: context.register(context.flateStream(TO_UNICODE)),
  }));
}

const hex = (text: string) => PDFHexString.of(Array.from({ length: text.length }, (_, i) => text.charCodeAt(i).toString(16).padStart(4, "0")).join(""));

export interface PageWords {
  /** Its number, from 0. */
  page: number;
  words: ReadWord[];
}

/** Puts words over the pages that nobody sees, to search, select and copy what a scan shows. */
export async function addTextLayer(file: Blob, pages: readonly PageWords[]): Promise<Blob> {
  const doc = await loadPdf(file);
  const all = doc.getPages();
  const font = emptyFont(doc);
  for (const { page: index, words } of pages) {
    const page = all[index];
    if (!page || !words.length) continue;
    const seen = new SeenPage(page);
    const key = page.node.newFontDictionary("Read", font);
    const angle = radians(seen.turn);
    const [cos, sin] = [Math.round(Math.cos(angle)), Math.round(Math.sin(angle))];
    page.pushOperators(beginText(), setTextRenderingMode(TextRenderingMode.Invisible), ...words.flatMap(({ text, ...area }) => {
      const size = area.height * seen.height;
      const at = seen.point(area.x * seen.width, (1 - area.y - area.height) * seen.height);
      return [
        setFontAndSize(key, size),
        // Every letter is half as wide as high. This makes the word as wide as it is in the picture.
        setCharacterSqueeze((area.width * seen.width * 100) / (text.length * size * 0.5)),
        setTextMatrix(cos, sin, -sin, cos, at.x, at.y),
        showText(hex(`${text} `)),
      ];
    }), endText());
  }
  doc.catalog.delete(name("StructTreeRoot"));
  return savePdf(doc);
}
