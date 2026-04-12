import { describe, it, expect } from "vitest";
import { isPortrait, isLandscape, getAspectRatio } from "../layout-utils";

describe("isPortrait", () => {
  it("returns true for 1080x1920 (9:16 portrait)", () => {
    expect(isPortrait(1080, 1920)).toBe(true);
  });

  it("returns true for 720x1280", () => {
    expect(isPortrait(720, 1280)).toBe(true);
  });

  it("returns false for 1920x1080 (16:9 landscape)", () => {
    expect(isPortrait(1920, 1080)).toBe(false);
  });

  it("returns false for 3840x2160 (4K landscape)", () => {
    expect(isPortrait(3840, 2160)).toBe(false);
  });

  it("returns false for square dimensions (1080x1080)", () => {
    expect(isPortrait(1080, 1080)).toBe(false);
  });
});

describe("isLandscape", () => {
  it("returns true for 1920x1080 (16:9 landscape)", () => {
    expect(isLandscape(1920, 1080)).toBe(true);
  });

  it("returns true for 3840x2160 (4K landscape)", () => {
    expect(isLandscape(3840, 2160)).toBe(true);
  });

  it("returns false for 1080x1920 (9:16 portrait)", () => {
    expect(isLandscape(1080, 1920)).toBe(false);
  });

  it("returns false for square dimensions (1080x1080)", () => {
    expect(isLandscape(1080, 1080)).toBe(false);
  });
});

describe("getAspectRatio", () => {
  it('returns "16:9" for 1920x1080', () => {
    expect(getAspectRatio(1920, 1080)).toBe("16:9");
  });

  it('returns "16:9" for 3840x2160 (4K)', () => {
    expect(getAspectRatio(3840, 2160)).toBe("16:9");
  });

  it('returns "9:16" for 1080x1920', () => {
    expect(getAspectRatio(1080, 1920)).toBe("9:16");
  });

  it('returns "9:16" for 720x1280', () => {
    expect(getAspectRatio(720, 1280)).toBe("9:16");
  });

  it('returns "custom" for non-standard dimensions', () => {
    expect(getAspectRatio(800, 600)).toBe("custom");
  });

  it('returns "custom" for square dimensions', () => {
    expect(getAspectRatio(1080, 1080)).toBe("custom");
  });
});
