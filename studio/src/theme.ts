import { loadFont } from "@remotion/google-fonts/Poppins";

const { fontFamily } = loadFont("normal", {
  weights: ["400", "500", "600", "700", "800"],
  subsets: ["latin", "latin-ext"],
});

export const FONT = fontFamily;
export const MONO = "Consolas, 'Courier New', monospace";

// Content Studio video brand: white, blue (sampled from the course logo) and yellow.
export const C = {
  blue: "#0E13AF",
  blueDark: "#080B6E",
  blueSoft: "#E8E9FB",
  blueMid: "#5A5FD6",
  yellow: "#FFC20E",
  yellowSoft: "#FFF4D1",
  white: "#FFFFFF",
  ink: "#141633",
  grey: "#6B6F8A",
  greyLight: "#EEF0F6",
  red: "#E5383B",
  redSoft: "#FDE4E4",
  green: "#17A663",
  greenSoft: "#DDF5E9",
};

export const FPS = 30;
export const W = 1920;
export const H = 1080;
