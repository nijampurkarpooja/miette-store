import localFont from "next/font/local";

const fraunces = localFont({
  variable: "--font-fraunces",
  adjustFontFallback: "Times New Roman",
  src: [
    {
      path: "./fraunces-normal-variable-latin.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "./fraunces-italic-variable-latin.woff2",
      weight: "100 900",
      style: "italic",
    },
  ],
});

const frauncesExt = localFont({
  variable: "--font-fraunces-ext",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
  src: [
    {
      path: "./fraunces-normal-variable-latin-ext.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "./fraunces-italic-variable-latin-ext.woff2",
      weight: "100 900",
      style: "italic",
    },
  ],
});

const dmSans = localFont({
  variable: "--font-dm-sans",
  src: "./dm-sans-normal-variable-latin.woff2",
  weight: "100 1000",
});

const dmSansExt = localFont({
  variable: "--font-dm-sans-ext",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
  src: "./dm-sans-normal-variable-latin-ext.woff2",
  weight: "100 1000",
});

const spaceMono = localFont({
  variable: "--font-space-mono",
  adjustFontFallback: false,
  src: [
    { path: "./space-mono-normal-400-latin.woff2", weight: "400" },
    { path: "./space-mono-normal-700-latin.woff2", weight: "700" },
  ],
});

const spaceMonoExt = localFont({
  variable: "--font-space-mono-ext",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
  src: [
    { path: "./space-mono-normal-400-latin-ext.woff2", weight: "400" },
    { path: "./space-mono-normal-700-latin-ext.woff2", weight: "700" },
  ],
});

export const fontVariables = [
  fraunces,
  frauncesExt,
  dmSans,
  dmSansExt,
  spaceMono,
  spaceMonoExt,
]
  .map((font) => font.variable)
  .join(" ");
