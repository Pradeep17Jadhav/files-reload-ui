import { AppError } from "../../lib/errors";
import type { InputKind } from "../../lib/fileType";
import { sum } from "../../lib/numbers";
import { ascii, be32, bytesOf, concat, fromText, le32, putBe32, putLe32, type Bytes } from "./bytes";
import { boxesIn, moovOf, read, type Box } from "./mp4";
import { NO_TAGS, TEXT_TAGS, type Tags, type TextTag } from "./types";

/** Reads and writes what a player shows about a song. The sound itself is never touched. */

const utf8 = new TextEncoder();
const fromUtf8 = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
const pictureType = (bytes: Uint8Array) => (bytes[0] === 0x89 ? "image/png" : ascii(bytes, 0, 3) === "GIF" ? "image/gif" : ascii(bytes, 8, 4) === "WEBP" ? "image/webp" : "image/jpeg");
const pictureOf = (bytes: Uint8Array): Blob | null => (bytes.length ? new Blob([bytes.slice()], { type: pictureType(bytes) }) : null);
/** Several values, such as two artists, in the one field that people see here. */
const together = (values: readonly string[]): string => values.map((value) => value.trim()).filter(Boolean).join("; ");
const clean = (text: string) => together(text.split("\0"));

// ID3, at the start of MP3 files and inside of WAV files.

const FRAMES: Record<TextTag, string> = {
  title: "TIT2", artist: "TPE1", album: "TALB", albumArtist: "TPE2", year: "TYER", genre: "TCON", track: "TRCK", disc: "TPOS", composer: "TCOM", comment: "COMM", lyrics: "USLT", bpm: "TBPM", key: "TKEY",
};
/** These have a language and a name of their own before their text. Programs also keep notes for themselves in them, always with a name. */
const NAMED = ["COMM", "USLT"];
/** The names in version 2.2, and the year in version 2.4. */
const OLD: Record<string, string> = { TT2: "TIT2", TP1: "TPE1", TAL: "TALB", TYE: "TYER", TCO: "TCON", TRK: "TRCK", TP2: "TPE2", TPA: "TPOS", TCM: "TCOM", TBP: "TBPM", TKE: "TKEY", COM: "COMM", ULT: "USLT", PIC: "APIC", TDRC: "TYER" };

const syncsafe = (bytes: Uint8Array, at: number) => (bytes[at]! << 21) | (bytes[at + 1]! << 14) | (bytes[at + 2]! << 7) | bytes[at + 3]!;
/** Where the sound begins, after the tag. */
export const id3Length = (bytes: Uint8Array): number => (ascii(bytes, 0, 3) === "ID3" ? 10 + syncsafe(bytes, 6) + (bytes[5]! & 16 ? 10 : 0) : 0);

function decodeText(bytes: Uint8Array, encoding: number): string {
  if (encoding === 1 || encoding === 2) {
    const little = bytes[0] === 0xff && bytes[1] === 0xfe;
    const marked = little || (bytes[0] === 0xfe && bytes[1] === 0xff);
    return new TextDecoder(little || (!marked && encoding === 1) ? "utf-16le" : "utf-16be").decode(marked ? bytes.subarray(2) : bytes);
  }
  return new TextDecoder(encoding === 3 ? "utf-8" : "windows-1252").decode(bytes);
}

interface Frame {
  id: string;
  data: Uint8Array;
}

function id3Frames(bytes: Uint8Array): Frame[] {
  const end = Math.min(bytes.length, 10 + syncsafe(bytes, 6));
  const version = bytes[3]!;
  let body = bytes.subarray(10, end);
  if (bytes[5]! & 128 && version < 4) body = body.filter((byte, i) => !(byte === 0 && body[i - 1] === 0xff));
  let at = bytes[5]! & 64 ? (version === 4 ? syncsafe(body, 0) : be32(body, 0) + 4) : 0;
  const frames: Frame[] = [];
  const head = version === 2 ? 6 : 10;
  while (at + head < body.length && body[at]) {
    const name = ascii(body, at, version === 2 ? 3 : 4);
    const size = version === 2 ? (body[at + 3]! << 16) | (body[at + 4]! << 8) | body[at + 5]! : version === 4 ? syncsafe(body, at + 4) : be32(body, at + 4);
    if (!/^[A-Z0-9]+$/.test(name) || at + head + size > body.length) break;
    const flags = version === 2 ? 0 : body[at + 9]!;
    let data = body.subarray(at + head, at + head + size);
    if (version === 4 && flags & 1) data = data.subarray(4);
    if (version === 4 && flags & 2) { const all = data; data = all.filter((byte, i) => !(byte === 0 && all[i - 1] === 0xff)); }
    // Packed or locked frames are left out.
    if (size && !(version === 4 ? flags & 12 : flags & 192)) frames.push({ id: version === 2 && name === "PIC" ? "PIC" : OLD[name] ?? name, data });
    at += head + size;
  }
  return frames;
}

function id3Picture({ id, data }: Frame): { bytes: Uint8Array; front: boolean } {
  const wide = data[0] === 1 || data[0] === 2;
  let at = id === "PIC" ? 4 : data.indexOf(0, 1) + 1;
  const front = data[at] === 3;
  at++;
  if (wide) { while (at + 1 < data.length && (data[at] || data[at + 1])) at += 2; at += 2; } else at = data.indexOf(0, at) + 1;
  return { bytes: data.subarray(at), front };
}

/** The name and the text of a comment or of lyrics. */
function namedText({ data }: Frame): { name: string; text: string } {
  const encoding = data[0]!;
  const wide = encoding === 1 || encoding === 2;
  let end = 4;
  while (end < data.length && (data[end] || (wide && data[end + 1]))) end += wide ? 2 : 1;
  return { name: clean(decodeText(data.subarray(4, end), encoding)), text: clean(decodeText(data.subarray(end + (wide ? 2 : 1)), encoding)) };
}
const textOf = (frame: Frame): string => {
  if (!NAMED.includes(frame.id)) return clean(decodeText(frame.data.subarray(1), frame.data[0]!)).replace(/^\((\d+)\)(.+)$/, "$2");
  const { name, text } = namedText(frame);
  return name ? "" : text;
};

function readId3(bytes: Uint8Array): Tags {
  const tags: Tags = { ...NO_TAGS };
  let front = false;
  for (const frame of id3Frames(bytes)) {
    const name = TEXT_TAGS.find((tag) => FRAMES[tag] === frame.id);
    if (name && !tags[name]) tags[name] = textOf(frame);
    if ((frame.id === "APIC" || frame.id === "PIC") && !front) {
      const picture = id3Picture(frame);
      front = picture.front;
      tags.cover = pictureOf(picture.bytes) ?? tags.cover;
    }
  }
  return tags;
}

async function writeId3(tags: Tags, before: Uint8Array | null): Promise<Bytes> {
  const ours = [...Object.values(FRAMES), "APIC", "PIC"];
  const frames: Frame[] = before && before[3]! > 2 ? id3Frames(before).filter((frame) => frame.id.length === 4 && (!ours.includes(frame.id) || (NAMED.includes(frame.id) && namedText(frame).name))) : [];
  for (const name of TEXT_TAGS) {
    if (!tags[name]) continue;
    // UTF-16, since many players do not know UTF-8 here.
    const text = new Uint8Array(2 + tags[name].length * 2);
    text.set([0xff, 0xfe]);
    for (let i = 0; i < tags[name].length; i++) { const code = tags[name].charCodeAt(i); text[2 + i * 2] = code & 255; text[3 + i * 2] = code >> 8; }
    const start = NAMED.includes(FRAMES[name]) ? Uint8Array.of(1, 101, 110, 103, 0xff, 0xfe, 0, 0) : Uint8Array.of(1);
    frames.push({ id: FRAMES[name], data: concat([start, text]) });
  }
  if (tags.cover) {
    const picture = await bytesOf(tags.cover);
    frames.push({ id: "APIC", data: concat([Uint8Array.of(0), fromText(`${pictureType(picture)}\0`), Uint8Array.of(3, 0), picture]) });
  }
  if (!frames.length) return new Uint8Array(0);
  const body = concat(frames.flatMap(({ id, data }) => [fromText(id), putBe32(data.length), Uint8Array.of(0, 0), data]));
  const size = body.length;
  return concat([fromText("ID3"), Uint8Array.of(3, 0, 0, (size >> 21) & 127, (size >> 14) & 127, (size >> 7) & 127, size & 127), body]);
}

// The comments of FLAC and OGG.

/** The first name is the one that is written. */
const COMMENTS: Record<TextTag, readonly [string, ...string[]]> = {
  title: ["TITLE"], artist: ["ARTIST"], album: ["ALBUM"], albumArtist: ["ALBUMARTIST", "ALBUM ARTIST"], year: ["DATE", "YEAR"], genre: ["GENRE"], track: ["TRACKNUMBER"], disc: ["DISCNUMBER"],
  composer: ["COMPOSER"], comment: ["COMMENT", "DESCRIPTION"], lyrics: ["LYRICS", "UNSYNCEDLYRICS"], bpm: ["BPM"], key: ["INITIALKEY", "KEY"],
};
const PICTURE = "METADATA_BLOCK_PICTURE";

function readComments(bytes: Uint8Array): { maker: string; list: string[] } {
  let at = 0;
  const next = () => { const size = le32(bytes, at); at += 4 + size; return fromUtf8(bytes.subarray(at - size, at)); };
  const maker = next();
  const count = le32(bytes, at);
  at += 4;
  const list: string[] = [];
  for (let i = 0; i < count && at + 4 <= bytes.length; i++) list.push(next());
  return { maker, list };
}

function readPictureBlock(bytes: Uint8Array): { bytes: Uint8Array; front: boolean } {
  const type = be32(bytes, 0);
  let at = 4;
  at += 4 + be32(bytes, at);
  at += 4 + be32(bytes, at) + 16;
  return { bytes: bytes.subarray(at + 4, at + 4 + be32(bytes, at)), front: type === 3 };
}
function writePictureBlock(picture: Uint8Array): Bytes {
  const type = fromText(pictureType(picture));
  return concat([putBe32(3), putBe32(type.length), type, putBe32(0), new Uint8Array(16), putBe32(picture.length), picture]);
}

function tagsOfComments(list: readonly string[]): Tags {
  const tags: Tags = { ...NO_TAGS };
  const valuesOf = (name: string) => list.filter((item) => item.slice(0, name.length + 1).toUpperCase() === `${name}=`).map((item) => item.slice(name.length + 1));
  for (const name of TEXT_TAGS) tags[name] = COMMENTS[name].map((each) => together(valuesOf(each))).find(Boolean) ?? "";
  const [picture] = valuesOf(PICTURE);
  try {
    if (picture) tags.cover = pictureOf(readPictureBlock(Uint8Array.from(atob(picture), (letter) => letter.charCodeAt(0))).bytes);
  } catch {
    // A broken picture is no reason to lose the words.
  }
  return tags;
}

function writeComments({ maker, list }: { maker: string; list: string[] }, tags: Tags, picture: Uint8Array | null): Bytes {
  const ours = [...Object.values(COMMENTS).flat(), "COVERART", PICTURE];
  const items = [...list.filter((item) => !ours.includes(item.split("=")[0]!.toUpperCase())), ...TEXT_TAGS.flatMap((name) => (tags[name] ? [`${COMMENTS[name][0]}=${tags[name]}`] : []))];
  if (picture) {
    let text = "";
    const block = writePictureBlock(picture);
    for (let i = 0; i < block.length; i += 0x8000) text += String.fromCharCode(...block.subarray(i, i + 0x8000));
    items.push(`${PICTURE}=${btoa(text)}`);
  }
  const text = (words: string) => { const bytes = utf8.encode(words); return concat([putLe32(bytes.length), bytes]); };
  return concat([text(maker), putLe32(items.length), ...items.map(text)]);
}

interface FlacBlock {
  type: number;
  data: Uint8Array;
}
function flacBlocks(bytes: Bytes): { blocks: FlacBlock[]; rest: Bytes } {
  let at = id3Length(bytes) + 4;
  const blocks: FlacBlock[] = [];
  for (let last = false; !last && at + 4 <= bytes.length; ) {
    last = bytes[at]! > 127;
    const size = be32(bytes, at) & 0xffffff;
    blocks.push({ type: bytes[at]! & 127, data: bytes.subarray(at + 4, at + 4 + size) });
    at += 4 + size;
  }
  return { blocks, rest: bytes.subarray(at) };
}

/** Everything before the sound. */
async function flacHead(file: Blob): Promise<Bytes> {
  let at = id3Length(await read(file, 0, 10)) + 4;
  for (let last = false; !last && at < file.size; ) {
    const head = await read(file, at, 4);
    last = head[0]! > 127;
    at += 4 + (be32(head, 0) & 0xffffff);
  }
  return read(file, 0, at);
}

const [COMMENT_BLOCK, PICTURE_BLOCK, PADDING_BLOCK] = [4, 6, 1];

function readFlac(bytes: Bytes): Tags {
  const { blocks } = flacBlocks(bytes);
  const comments = blocks.find(({ type }) => type === COMMENT_BLOCK);
  const tags = comments ? tagsOfComments(readComments(comments.data).list) : { ...NO_TAGS };
  const pictures = blocks.filter(({ type }) => type === PICTURE_BLOCK).map(({ data }) => readPictureBlock(data));
  const picture = pictures.find(({ front }) => front) ?? pictures[0];
  return picture ? { ...tags, cover: pictureOf(picture.bytes) } : tags;
}

async function writeFlacTags(bytes: Bytes, tags: Tags): Promise<BlobPart[]> {
  const { blocks, rest } = flacBlocks(bytes);
  const before = blocks.find(({ type }) => type === COMMENT_BLOCK);
  const kept = blocks.filter(({ type }) => ![COMMENT_BLOCK, PICTURE_BLOCK, PADDING_BLOCK].includes(type));
  kept.push({ type: COMMENT_BLOCK, data: writeComments(before ? readComments(before.data) : { maker: "FilesReload", list: [] }, tags, null) });
  if (tags.cover) kept.push({ type: PICTURE_BLOCK, data: writePictureBlock(await bytesOf(tags.cover)) });
  // The size of a block has 24 bits.
  if (kept.some(({ data }) => data.length > 0xffffff)) throw new AppError("too-large");
  return [concat([fromText("fLaC"), ...kept.flatMap(({ type, data }, i) => [putBe32(((i === kept.length - 1 ? 128 : 0) | type) * 2 ** 24 + data.length), data])]), rest];
}

// OGG: pages with parts of packets. The second packet has the comments.

const OGG_CRC = Uint32Array.from({ length: 256 }, (_, i) => { let value = i << 24; for (let n = 0; n < 8; n++) value = value & 0x80000000 ? (value << 1) ^ 0x04c11db7 : value << 1; return value >>> 0; });
function sealPage(page: Uint8Array): void {
  page.fill(0, 22, 26);
  let crc = 0;
  for (const byte of page) crc = ((crc << 8) ^ OGG_CRC[(crc >>> 24) ^ byte]!) >>> 0;
  page.set(putLe32(crc), 22);
}

interface OggHead {
  /** The first packets, which say what the file is. */
  packets: Bytes[];
  /** Where the pages with sound begin, and the number of the first of them. */
  at: number;
  number: number;
  serial: Uint8Array;
}
function oggHead(bytes: Uint8Array): OggHead {
  const packets: Bytes[] = [];
  let parts: Uint8Array[] = [];
  let at = 0;
  let wanted = 3;
  let number = 0;
  while (packets.length < wanted && ascii(bytes, at, 4) === "OggS") {
    const count = bytes[at + 26]!;
    let body = at + 27 + count;
    if (body + sum(bytes.subarray(at + 27, body)) > bytes.length) throw new AppError("damaged");
    for (let i = 0; i < count; i++) {
      const size = bytes[at + 27 + i]!;
      parts.push(bytes.subarray(body, body + size));
      body += size;
      if (size < 255) {
        packets.push(concat(parts));
        parts = [];
        if (ascii(packets[0]!, 0, 8) === "OpusHead") wanted = 2;
      }
    }
    at = body;
    number++;
  }
  if (packets.length !== wanted) throw new AppError("damaged");
  return { packets, at, number, serial: bytes.slice(14, 18) };
}
const commentStart = (packet: Uint8Array) => (ascii(packet, 0, 8) === "OpusTags" ? 8 : 7);

const readOgg = (bytes: Uint8Array): Tags => { const packet = oggHead(bytes).packets[1]!; return tagsOfComments(readComments(packet.subarray(commentStart(packet))).list); };

/** The first part of the file that has all of its details. A cover can make them long. */
async function oggStart(file: Blob): Promise<Bytes> {
  for (let size = 1 << 18; size < file.size; size *= 8) {
    const bytes = await read(file, 0, size);
    try {
      oggHead(bytes);
      return bytes;
    } catch {
      // They go on after it.
    }
  }
  return bytesOf(file);
}

async function writeOggTags(bytes: Bytes, tags: Tags): Promise<BlobPart[]> {
  const { packets, at, number, serial } = oggHead(bytes);
  const before = packets[1]!;
  const start = commentStart(before);
  packets[1] = concat([before.subarray(0, start), writeComments(readComments(before.subarray(start)), tags, tags.cover ? await bytesOf(tags.cover) : null), Uint8Array.of(...(start === 7 ? [1] : []))]);
  const pages: Uint8Array[] = [];
  const page = (sizes: number[], body: Uint8Array, flags: number, ends: boolean) => {
    const made = concat([fromText("OggS"), Uint8Array.of(0, flags), new Uint8Array(8).fill(ends ? 0 : 255), serial, putLe32(pages.length), new Uint8Array(4), Uint8Array.of(sizes.length, ...sizes), body]);
    sealPage(made);
    pages.push(made);
  };
  page([...new Array<number>(Math.floor(packets[0]!.length / 255)).fill(255), packets[0]!.length % 255], packets[0]!, 2, true);
  const rest = packets.slice(1);
  const body = concat(rest);
  const sizes = rest.flatMap((packet) => [...new Array<number>(Math.floor(packet.length / 255)).fill(255), packet.length % 255]);
  for (let i = 0, from = 0; i < sizes.length; i += 255) {
    const own = sizes.slice(i, i + 255);
    const size = sum(own);
    page(own, body.subarray(from, from + size), i && sizes[i - 1] === 255 ? 1 : 0, own.some((value) => value < 255));
    from += size;
  }
  const sound = bytes.subarray(at);
  if (pages.length !== number) {
    for (let from = 0; ascii(sound, from, 4) === "OggS"; ) {
      const count = sound[from + 26]!;
      const end = from + 27 + count + sum(sound.subarray(from + 27, from + 27 + count));
      const whole = sound.subarray(from, end);
      if (serial.every((byte, i) => whole[14 + i] === byte)) {
        whole.set(putLe32(le32(whole, 18) + pages.length - number), 18);
        sealPage(whole);
      }
      from = end;
    }
  }
  return [concat(pages), sound];
}

// M4A: boxes in boxes.

const box = (type: string, ...content: Uint8Array[]): Bytes => { const body = concat(content); return concat([putBe32(body.length + 8), fromText(type), body]); };

type PlainTag = Exclude<TextTag, "track" | "disc" | "bpm" | "key">;
const ITEMS: Record<PlainTag, string> = { title: "©nam", artist: "©ART", album: "©alb", albumArtist: "aART", year: "©day", genre: "©gen", composer: "©wrt", comment: "©cmt", lyrics: "©lyr" };
/** `3/12` as whole numbers. */
const PLACES = { track: "trkn", disc: "disk" } as const;
/** An item that says its own name. */
const isKey = (bytes: Uint8Array, item: Box): boolean => { const name = item.type === "----" ? inside(bytes, item, "name") : undefined; return !!name && fromUtf8(bytes.subarray(name.body + 4, name.end)).toLowerCase() === "initialkey"; };

/** `udta`, `meta` and `ilst`, each inside the one before. Some writers give `meta` four more bytes at its start. */
const inside = (bytes: Uint8Array, box: Box | undefined, type: string): Box | undefined => {
  if (!box) return undefined;
  const from = box.type === "meta" && ascii(bytes, box.body + 4, 4) !== "hdlr" ? box.body + 4 : box.body;
  return boxesIn(bytes, from, box.end).find((each) => each.type === type);
};
const moovIn = (bytes: Uint8Array): Box => { const moov = boxesIn(bytes, 0, bytes.length).find(({ type }) => type === "moov"); if (!moov) throw new AppError("damaged"); return moov; };
const itemsOf = (bytes: Uint8Array, moov: Box): Box[] => { const list = inside(bytes, inside(bytes, inside(bytes, moov, "udta"), "meta"), "ilst"); return list ? boxesIn(bytes, list.body, list.end) : []; };

function readM4a(bytes: Uint8Array): Tags {
  const tags: Tags = { ...NO_TAGS };
  for (const item of itemsOf(bytes, moovIn(bytes))) {
    const data = inside(bytes, item, "data");
    if (!data) continue;
    const value = bytes.subarray(data.body + 8, data.end);
    const name = (Object.keys(ITEMS) as PlainTag[]).find((tag) => ITEMS[tag] === item.type);
    const place = (["track", "disc"] as const).find((tag) => PLACES[tag] === item.type);
    if (name) tags[name] = fromUtf8(value).trim();
    else if (place) tags[place] = [(value[2]! << 8) | value[3]!, (value[4]! << 8) | value[5]!].filter(Boolean).join("/");
    else if (item.type === "tmpo") tags.bpm = String(value.reduce((sum, byte) => sum * 256 + byte, 0) || "");
    else if (isKey(bytes, item)) tags.key = fromUtf8(value).trim();
    else if (item.type === "covr" && !tags.cover) tags.cover = pictureOf(value);
  }
  return tags;
}

async function writeM4aTags(bytes: Bytes, tags: Tags): Promise<BlobPart[]> {
  const moov = moovIn(bytes);
  const data = (kind: number, value: Uint8Array) => box("data", putBe32(kind), putBe32(0), value);
  const ours = [...Object.values(ITEMS), ...Object.values(PLACES), "tmpo", "covr", "gnre"];
  const items = itemsOf(bytes, moov).filter((item) => !ours.includes(item.type) && !isKey(bytes, item)).map(({ at, end }) => bytes.subarray(at, end));
  for (const name of Object.keys(ITEMS) as PlainTag[]) if (tags[name]) items.push(box(ITEMS[name], data(1, utf8.encode(tags[name]))));
  for (const name of ["track", "disc"] as const) {
    const [place = 0, total = 0] = tags[name].split("/").map((part) => Math.min(65535, parseInt(part, 10) || 0));
    if (place) items.push(box(PLACES[name], data(0, Uint8Array.of(0, 0, place >> 8, place, total >> 8, total, ...(name === "track" ? [0, 0] : [])))));
  }
  const bpm = Math.min(65535, Math.round(Number(tags.bpm.replace(",", "."))) || 0);
  if (bpm > 0) items.push(box("tmpo", data(21, Uint8Array.of(bpm >> 8, bpm))));
  if (tags.key) items.push(box("----", box("mean", new Uint8Array(4), fromText("com.apple.iTunes")), box("name", new Uint8Array(4), fromText("initialkey")), data(1, utf8.encode(tags.key))));
  if (tags.cover) { const picture = await bytesOf(tags.cover); items.push(box("covr", data(pictureType(picture) === "image/png" ? 14 : 13, picture))); }
  const handler = box("hdlr", new Uint8Array(8), fromText("mdirappl"), new Uint8Array(9));
  const meta = box("meta", new Uint8Array(4), handler, box("ilst", ...items));
  const udta = inside(bytes, moov, "udta");
  const others = udta ? boxesIn(bytes, udta.body, udta.end).filter(({ type }) => type !== "meta").map(({ at, end }) => bytes.subarray(at, end)) : [];
  const parts = boxesIn(bytes, moov.body, moov.end).filter(({ type }) => type !== "udta").map(({ at, end }) => bytes.subarray(at, end));
  const made = box("moov", ...parts, box("udta", ...others, meta));
  // The places of the sound move along when this part before it changes its size.
  const moved = made.length - (moov.end - moov.at);
  const visit = (from: number, to: number) => {
    for (const each of boxesIn(made, from, to)) {
      if (["trak", "mdia", "minf", "stbl"].includes(each.type)) visit(each.body, each.end);
      if (each.type !== "stco" && each.type !== "co64") continue;
      const wide = each.type === "co64";
      for (let i = 0, at = each.body + 8; i < be32(made, each.body + 4); i++, at += wide ? 8 : 4) {
        const place = wide ? be32(made, at) * 2 ** 32 + be32(made, at + 4) : be32(made, at);
        if (place < moov.at) continue;
        if (wide) made.set(putBe32(Math.floor((place + moved) / 2 ** 32)), at);
        made.set(putBe32((place + moved) % 2 ** 32), wide ? at + 4 : at);
      }
    }
  };
  visit(8, made.length);
  return [bytes.subarray(0, moov.at), made, bytes.subarray(moov.end)];
}

// WAV: chunks. Players read either of the two that are written here.

const INFO: Partial<Record<TextTag, string>> = { title: "INAM", artist: "IART", album: "IPRD", year: "ICRD", genre: "IGNR", track: "ITRK", comment: "ICMT" };
function chunksIn(bytes: Uint8Array, from: number, to: number): Box[] {
  const chunks: Box[] = [];
  for (let at = from; at + 8 <= to; ) {
    const size = le32(bytes, at + 4);
    chunks.push({ type: ascii(bytes, at, 4), at, body: at + 8, end: Math.min(to, at + 8 + size) });
    at += 8 + size + (size % 2);
  }
  return chunks;
}
/** In pieces, since the sound is one of them, and should not be copied. */
const chunk = (type: string, body: Bytes): Bytes[] => [fromText(type), putLe32(body.length), body, new Uint8Array(body.length % 2)];

/** The file without its sound: only the chunks that can have details. */
async function wavDetails(file: Blob): Promise<Bytes> {
  const parts: Uint8Array[] = [await read(file, 0, 12)];
  for (let at = 12; at + 8 <= file.size; ) {
    const head = await read(file, at, 8);
    const size = le32(head, 4) + (le32(head, 4) % 2);
    if (["LIST", "ID3 "].includes(ascii(head, 0, 4).toUpperCase())) parts.push(await read(file, at, 8 + size));
    at += 8 + size;
  }
  return concat(parts);
}

function readWav(bytes: Uint8Array): Tags {
  const chunks = chunksIn(bytes, 12, bytes.length);
  const id3 = chunks.find(({ type }) => type.toLowerCase() === "id3 ");
  if (id3 && ascii(bytes, id3.body, 3) === "ID3") return readId3(bytes.subarray(id3.body, id3.end));
  const tags: Tags = { ...NO_TAGS };
  const info = chunks.find(({ type, body }) => type === "LIST" && ascii(bytes, body, 4) === "INFO");
  for (const { type, body, end } of info ? chunksIn(bytes, info.body + 4, info.end) : []) {
    const name = TEXT_TAGS.find((tag) => INFO[tag] === type);
    if (name) tags[name] = clean(fromUtf8(bytes.subarray(body, end)));
  }
  return tags;
}

async function writeWavTags(bytes: Bytes, tags: Tags): Promise<BlobPart[]> {
  const chunks = chunksIn(bytes, 12, bytes.length);
  const old = chunks.find(({ type }) => type.toLowerCase() === "id3 ");
  const kept = chunks.filter(({ type, body }) => type.toLowerCase() !== "id3 " && !(type === "LIST" && ascii(bytes, body, 4) === "INFO"));
  const id3 = await writeId3(tags, old ? bytes.subarray(old.body, old.end) : null);
  const info = TEXT_TAGS.flatMap((name) => (tags[name] && INFO[name] ? chunk(INFO[name], concat([utf8.encode(tags[name]), new Uint8Array(1)])) : []));
  const parts = [...kept.flatMap(({ type, body, end }) => chunk(type, bytes.subarray(body, end))), ...(info.length ? chunk("LIST", concat([fromText("INFO"), ...info])) : []), ...(id3.length ? chunk("id3 ", id3) : [])];
  return [concat([fromText("RIFF"), putLe32(4 + sum(parts.map((part) => part.length))), fromText("WAVE")]), ...parts];
}

/** What is known about a song. Only the part of the file that has it is read. A file without anything, or with something unreadable, gives empty fields. */
export async function readTags(file: Blob, kind: InputKind): Promise<Tags> {
  try {
    switch (kind) {
      case "mp3":
      case "aac": {
        const size = id3Length(await read(file, 0, 10));
        return size ? readId3(await read(file, 0, size)) : { ...NO_TAGS };
      }
      case "flac": return readFlac(await flacHead(file));
      case "ogg": return readOgg(await oggStart(file));
      case "wav": return readWav(await wavDetails(file));
      case "m4a":
      case "mp4":
      case "mov": { const moov = await moovOf(file); return moov ? readM4a(moov) : { ...NO_TAGS }; }
      default: return { ...NO_TAGS };
    }
  } catch {
    return { ...NO_TAGS };
  }
}

/** About how many bytes details take in a file, and never fewer. OGG writes a cover as text. */
export const roomFor = (tags: Tags, kind: InputKind): number => 4096 + 3 * sum(TEXT_TAGS.map((name) => tags[name].length)) * (kind === "wav" ? 2 : 1) + (tags.cover?.size ?? 0) * (kind === "ogg" ? 1.4 : 1);

/** The same file with other details. Those of a kind that is not asked for here stay. */
export async function writeTags(file: Blob, kind: InputKind, tags: Tags): Promise<Blob> {
  const bytes = await bytesOf(file);
  const parts: BlobPart[] = await (async () => {
    switch (kind) {
      case "mp3": {
        const start = id3Length(bytes);
        // The old kind of details at the end would say something else.
        const end = ascii(bytes, bytes.length - 128, 3) === "TAG" ? bytes.length - 128 : bytes.length;
        return [await writeId3(tags, start ? bytes.subarray(0, start) : null), bytes.subarray(start, end)];
      }
      case "flac": return writeFlacTags(bytes, tags);
      case "ogg": return writeOggTags(bytes, tags);
      case "m4a": return writeM4aTags(bytes, tags);
      case "wav": return writeWavTags(bytes, tags);
      default: throw new AppError("cant-write");
    }
  })();
  return new Blob(parts, { type: file.type });
}
