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
  { name: "OxiPNG", inside: "@jsquash/oxipng", license: "MIT", copyright: "Copyright (c) 2016 Joshua Holmer", url: "https://github.com/shssoichiro/oxipng" },
  { name: "resize", inside: "@jsquash/resize", license: "MIT", copyright: "Copyright (c) 2015 PistonDevelopers", url: "https://github.com/PistonDevelopers/resize" },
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
