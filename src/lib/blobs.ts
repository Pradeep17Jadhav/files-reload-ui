import { MIME } from "./fileType";

export const bytesOf = async (blob: Blob): Promise<Uint8Array<ArrayBuffer>> => new Uint8Array(await blob.arrayBuffer());

export const pdfBlob = (data: Uint8Array<ArrayBuffer>): Blob => new Blob([data], { type: MIME.pdf });
