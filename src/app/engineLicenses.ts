/** Programs compiled into the WASM files. npm only shows the license of the package around them. */
export const ENGINES: readonly { name: string; inside: string; license: "BSD-3-Clause" | "BSD-2-Clause" | "Apache-2.0" | "MIT" | "IJG"; copyright: string; url: string }[] = [
  { name: "PDFium", inside: "@embedpdf/pdfium", license: "BSD-3-Clause", copyright: "Copyright 2014 The PDFium Authors", url: "https://pdfium.googlesource.com/pdfium/" },
  { name: "QPDF", inside: "@neslinesli93/qpdf-wasm", license: "Apache-2.0", copyright: "Copyright (c) 2005-2021 Jay Berkenbilt, 2022-2026 Jay Berkenbilt and Manfred Holger", url: "https://github.com/qpdf/qpdf" },
  { name: "MozJPEG", inside: "@jsquash/jpeg", license: "IJG", copyright: "Copyright (C) 1991-2020, Thomas G. Lane, Guido Vollbeding; Copyright (C) 2009-2024 D. R. Commander; Copyright (C) 2015 Viktor Szathmáry; Copyright 2014 Mozilla Corporation. This software is based in part on the work of the Independent JPEG Group.", url: "https://github.com/mozilla/mozjpeg" },
  { name: "libwebp", inside: "@jsquash/webp", license: "BSD-3-Clause", copyright: "Copyright (c) 2010, Google Inc.", url: "https://chromium.googlesource.com/webm/libwebp" },
  { name: "libavif", inside: "@jsquash/avif", license: "BSD-2-Clause", copyright: "Copyright 2019 Joe Drago", url: "https://github.com/AOMediaCodec/libavif" },
  { name: "AOM AV1 codec", inside: "@jsquash/avif", license: "BSD-2-Clause", copyright: "Copyright (c) 2016, Alliance for Open Media", url: "https://aomedia.googlesource.com/aom" },
  { name: "libjxl", inside: "@jsquash/jxl", license: "BSD-3-Clause", copyright: "Copyright (c) the JPEG XL Project Authors", url: "https://github.com/libjxl/libjxl" },
  { name: "Highway", inside: "@jsquash/jxl", license: "Apache-2.0", copyright: "Copyright The Highway Project Authors", url: "https://github.com/google/highway" },
  { name: "Brotli", inside: "@jsquash/jxl", license: "MIT", copyright: "Copyright (c) 2009, 2010, 2013-2016 by the Brotli Authors", url: "https://github.com/google/brotli" },
  { name: "skcms", inside: "@jsquash/jxl", license: "BSD-3-Clause", copyright: "Copyright (c) 2018 Google Inc.", url: "https://skia.googlesource.com/skcms/" },
  { name: "BlazeFace (short range), a model that finds faces", inside: "Blur faces", license: "Apache-2.0", copyright: "Copyright The MediaPipe Authors", url: "https://ai.google.dev/edge/mediapipe/solutions/vision/face_detector" },
  { name: "U²-Net (small), a model that finds what stands out", inside: "Remove background", license: "Apache-2.0", copyright: "Copyright Xuebin Qin and others", url: "https://github.com/xuebinqin/U-2-Net" },
  { name: "Tesseract OCR", inside: "tesseract.js-core", license: "Apache-2.0", copyright: "Copyright Google Inc. and the Tesseract authors", url: "https://github.com/tesseract-ocr/tesseract" },
  { name: "Leptonica", inside: "tesseract.js-core", license: "BSD-2-Clause", copyright: "Copyright (C) 2001-2020 Leptonica", url: "https://github.com/DanBloomberg/leptonica" },
  { name: "ONNX Runtime", inside: "onnxruntime-web", license: "MIT", copyright: "Copyright (c) Microsoft Corporation", url: "https://github.com/microsoft/onnxruntime" },
  { name: "libvorbis", inside: "wasm-media-encoders", license: "BSD-3-Clause", copyright: "Copyright (c) 2002-2020 Xiph.org Foundation", url: "https://gitlab.xiph.org/xiph/vorbis" },
  { name: "libogg", inside: "wasm-media-encoders", license: "BSD-3-Clause", copyright: "Copyright (c) 2002, Xiph.org Foundation", url: "https://gitlab.xiph.org/xiph/ogg" },
  { name: "Signalsmith Stretch", inside: "signalsmith-stretch", license: "MIT", copyright: "Copyright (c) 2022 Geraint Luff / Signalsmith Audio Ltd.", url: "https://signalsmith-audio.co.uk/code/stretch/" },
  { name: "ZXing-C++", inside: "zxing-wasm", license: "Apache-2.0", copyright: "Copyright 2016 Nu-book Inc., Copyright 2019-2026 Axel Waggershauser, Copyright ZXing authors", url: "https://github.com/zxing-cpp/zxing-cpp" },
  { name: "OxiPNG", inside: "@jsquash/oxipng", license: "MIT", copyright: "Copyright (c) 2016 Joshua Holmer", url: "https://github.com/shssoichiro/oxipng" },
  { name: "resize", inside: "@jsquash/resize", license: "MIT", copyright: "Copyright (c) 2015 PistonDevelopers", url: "https://github.com/PistonDevelopers/resize" },
];

/** Smaller libraries inside of those programs. `scripts/prerender.mjs` stops the build for an engine that is not credited here or above. */
export const PARTS: readonly { name: string; inside: string; license: string; copyright: string; url: string }[] = [
  { name: "FreeType", inside: "PDFium", license: "FreeType License", copyright: "Portions of this software are copyright The FreeType Project. All rights reserved", url: "https://freetype.org/license.html" },
  { name: "OpenJPEG", inside: "PDFium", license: "BSD-2-Clause", copyright: "Copyright (c) 2002-2014, Université catholique de Louvain (UCL), Belgium, and others", url: "https://github.com/uclouvain/openjpeg" },
  { name: "libjpeg-turbo", inside: "PDFium and QPDF", license: "IJG and BSD-3-Clause", copyright: "This software is based in part on the work of the Independent JPEG Group", url: "https://github.com/libjpeg-turbo/libjpeg-turbo" },
  { name: "libpng", inside: "PDFium and Tesseract OCR", license: "libpng license", copyright: "Copyright (c) 1995-2026 The PNG Reference Library Authors", url: "http://www.libpng.org/pub/png/src/libpng-LICENSE.txt" },
  { name: "libtiff", inside: "Tesseract OCR", license: "libtiff license", copyright: "Copyright (c) 1988-1997 Sam Leffler, Copyright (c) 1991-1997 Silicon Graphics, Inc.", url: "https://gitlab.com/libtiff/libtiff" },
  { name: "zlib", inside: "PDFium, QPDF and Tesseract OCR", license: "Zlib", copyright: "Copyright (C) 1995-2026 Jean-loup Gailly and Mark Adler", url: "https://zlib.net/zlib_license.html" },
  { name: "hqx", inside: "@jsquash/resize", license: "Apache-2.0", copyright: "Copyright its authors", url: "https://github.com/CryZe/wasmboy-rs/tree/master/hqx" },
  { name: "Magic Kernel", inside: "@jsquash/resize", license: "MIT", copyright: "Copyright (c) 2024 Serhii Tatarintsev", url: "https://github.com/SevInf/magic-kernel-rust" },
  { name: "MD5 by Solar Designer", inside: "hash-wasm", license: "public domain, or free to use without conditions", copyright: "Copyright (c) 2001 Alexander Peslyak", url: "https://openwall.info/wiki/people/solar/software/public-domain-source-code/md5" },
  { name: "SHA-1 by Steve Reid", inside: "hash-wasm", license: "public domain", copyright: "By Steve Reid", url: "https://github.com/Daninet/hash-wasm/blob/master/src/sha1.c" },
  { name: "SHA-2 from RHash", inside: "hash-wasm", license: "0BSD", copyright: "Copyright (c) 2010 Aleksey Kravchenko", url: "https://github.com/rhash/RHash" },
  { name: "Eigen", inside: "ONNX Runtime", license: "MPL-2.0", copyright: "Used unchanged, and its source code is at this link", url: "https://gitlab.com/libeigen/eigen" },
  { name: "Everything else in ONNX Runtime", inside: "ONNX Runtime", license: "several free licenses", copyright: "The link has all notices of the version used here", url: "https://github.com/microsoft/onnxruntime/blob/v1.31.1/ThirdPartyNotices.txt" },
];

const DISCLAIMER = `THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`;
const BSD2 = `Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.`;
const BSD3 = `${BSD2}

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.`;

export const TEXTS = {
  "BSD-2-Clause": `${BSD2}\n\n${DISCLAIMER}`,
  "BSD-3-Clause": `${BSD3}\n\n${DISCLAIMER}`,
  IJG: `${BSD3}\n\n${DISCLAIMER}`,
  MIT: `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`,
  "Apache-2.0": "Licensed under the Apache License, Version 2.0. The full text is shown with the @jsquash packages below, and at https://www.apache.org/licenses/LICENSE-2.0.",
} as const;
