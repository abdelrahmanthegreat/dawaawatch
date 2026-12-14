import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function luminance(hex: string) {
  const channels = hex.match(/[a-f\d]{2}/gi)?.map((value) => parseInt(value, 16) / 255) || [];
  const linear = channels.map((value) => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function ratio(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe("risk token contrast", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const token = (name: string) => css.match(new RegExp(`--${name}:\\s*(#[a-f\\d]{6})`, "i"))?.[1] || "";
  it("provides a color for every stored tier", () => {
    for (const tier of ["green", "yellow", "red", "grey"]) expect(token(`risk-${tier}`)).toMatch(/^#[a-f\d]{6}$/i);
  });
  it("passes 4.5:1 for every fill/text pair, with dark text on yellow", () => {
    expect(ratio(token("on-green"), token("risk-green"))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(token("on-yellow"), token("risk-yellow"))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(token("on-red"), token("risk-red"))).toBeGreaterThanOrEqual(4.5);
    expect(ratio("#1e293b", token("risk-grey"))).toBeGreaterThanOrEqual(4.5);
    expect(token("on-yellow")).toBe("#1e293b");
    expect(ratio("#526a71", "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(ratio("#8daeb2", "#082e38")).toBeGreaterThanOrEqual(4.5);
    expect(ratio("#9db9bd", "#082e38")).toBeGreaterThanOrEqual(4.5);
  });
});
