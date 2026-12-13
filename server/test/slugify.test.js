import { describe, it, expect } from "vitest";
import { slugify } from "../src/utils/slugify.js";

describe("slugify", () => {
  it("turns spaces into dashes and lowercases", () => {
    expect(slugify("Gift Boxes")).toBe("gift-boxes");
  });

  it("removes symbols", () => {
    expect(slugify("Bites & Pouches")).toBe("bites-pouches");
  });

  it("removes accents", () => {
    expect(slugify("Tsokolate ng Batangueño")).toBe("tsokolate-ng-batangueno");
  });

  it("collapses extra spaces and trims dashes", () => {
    expect(slugify("  gift   boxes  ")).toBe("gift-boxes");
  });
});
