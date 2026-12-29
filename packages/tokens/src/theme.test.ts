import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * `css/theme.css` sets the Niway values over the CSS variables that the @niway
 * registry components read. Every color variable must be defined for light,
 * `.dark` and the system dark preference.
 */
const css = readFileSync(new URL("../css/theme.css", import.meta.url), "utf8");

const REQUIRED = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--accent-foreground",
  "--destructive",
  "--border",
  "--input",
  "--ring",
  "--primary-text",
];

function block(selector: string): string {
  const start = css.indexOf(selector);
  if (start === -1) return "";
  return css.slice(start, css.indexOf("}", start));
}

function valueOf(scope: string, name: string): string | undefined {
  const match = new RegExp(`${name}:\\s*([^;]+);`).exec(scope);
  return match?.[1]?.trim().toLowerCase();
}

describe("theme.css", () => {
  const light = block(":root,");
  const dark = block(".dark,");
  const system = block(":root:not(");

  it.each(REQUIRED)("defines %s for light, .dark and system dark", (name) => {
    expect(valueOf(light, name), `${name} in light`).toBeDefined();
    expect(valueOf(dark, name), `${name} in .dark`).toBeDefined();
    expect(valueOf(system, name), `${name} in system dark`).toBe(valueOf(dark, name));
  });

  const declarations = (scope: string) =>
    Object.fromEntries(
      [...scope.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name = "", value = ""]) => [
        name,
        value.replace(/\s+/g, " ").trim(),
      ]),
    );

  it("uses the same dark values for the .dark class and the system setting", () => {
    expect(declarations(system)).toEqual(declarations(dark));
  });

  // A light value without a dark one also wins in dark mode.
  it("sets for dark every color and shadow it sets for light", () => {
    const structure = /^--(radius|font)-/;
    const missing = Object.keys(declarations(light)).filter(
      (name) => !structure.test(name) && !(name in declarations(dark)),
    );
    expect(missing).toEqual([]);
  });

  it("takes light and dark values from the Niway tokens", () => {
    expect(valueOf(light, "--background")).toBe("#ffffff");
    expect(valueOf(light, "--foreground")).toBe("#111111");
    expect(valueOf(light, "--destructive")).toBe("#c62a2f");
    expect(valueOf(light, "--primary")).toBe("#6c2bff");
    expect(valueOf(light, "--radius-md")).toBe("8px");
    expect(valueOf(dark, "--background")).toBe("#0b0b0d");
    expect(valueOf(dark, "--foreground")).toBe("#f4f4f6");
  });

  // --input outlines fields and the unchecked checkbox: WCAG 1.4.11 asks 3:1 for a control.
  it.each(["--card", "--background"])("keeps dark --input visible against %s", (surface) => {
    const luminance = (hex: string) => {
      const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
        const channel = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const input = luminance(valueOf(dark, "--input") ?? "");
    const behind = luminance(valueOf(dark, surface) ?? "");
    expect((input + 0.05) / (behind + 0.05)).toBeGreaterThanOrEqual(3);
  });

  it("uses the text-safe danger color for dark --destructive", () => {
    // web-ui reads --destructive as text color (alerts, field errors), so dark
    // mode needs the readable `danger` token, not the darker `dangerFill` fill.
    expect(valueOf(dark, "--destructive")).toBe("#ff8a8d");
  });
});
