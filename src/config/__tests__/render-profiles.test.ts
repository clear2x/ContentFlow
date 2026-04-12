import { describe, it, expect } from "vitest";
import {
  RenderProfileSchema,
  RENDER_PROFILES,
  getProfile,
  listProfiles,
  type RenderProfile,
} from "../render-profiles";

describe("RenderProfileSchema", () => {
  it("validates a valid profile object", () => {
    const validProfile: RenderProfile = {
      name: "test-profile",
      displayName: "Test Profile",
      width: 1920,
      height: 1080,
      fps: 30,
      codec: "h264",
      crf: 18,
      audioCodec: "aac",
      audioBitrate: "320k",
      format: "mp4",
    };

    const result = RenderProfileSchema.safeParse(validProfile);
    expect(result.success).toBe(true);
  });

  it("rejects missing required fields", () => {
    const incomplete = {
      name: "incomplete",
      // missing displayName, width, height, etc.
    };

    const result = RenderProfileSchema.safeParse(incomplete);
    expect(result.success).toBe(false);
  });

  it("rejects invalid codec values", () => {
    const invalidCodec = {
      name: "bad-codec",
      displayName: "Bad Codec",
      width: 1920,
      height: 1080,
      fps: 30,
      codec: "invalid",
      crf: 18,
      audioCodec: "aac",
      audioBitrate: "320k",
      format: "mp4",
    };

    const result = RenderProfileSchema.safeParse(invalidCodec);
    expect(result.success).toBe(false);
  });

  it("rejects negative width/height", () => {
    const negative = {
      name: "negative",
      displayName: "Negative",
      width: -1920,
      height: 1080,
      fps: 30,
      codec: "h264",
      crf: 18,
      audioCodec: "aac",
      audioBitrate: "320k",
      format: "mp4",
    };

    const result = RenderProfileSchema.safeParse(negative);
    expect(result.success).toBe(false);
  });
});

describe("RENDER_PROFILES", () => {
  it("contains 4 preset profiles", () => {
    const keys = Object.keys(RENDER_PROFILES);
    expect(keys).toHaveLength(4);
  });

  it('has "1080p-landscape" profile with 1920x1080', () => {
    const profile = RENDER_PROFILES["1080p-landscape"];
    expect(profile).toBeDefined();
    expect(profile.width).toBe(1920);
    expect(profile.height).toBe(1080);
    expect(profile.codec).toBe("h264");
    expect(profile.format).toBe("mp4");
  });

  it('has "1080p-portrait" profile with 1080x1920', () => {
    const profile = RENDER_PROFILES["1080p-portrait"];
    expect(profile).toBeDefined();
    expect(profile.width).toBe(1080);
    expect(profile.height).toBe(1920);
    expect(profile.codec).toBe("h264");
    expect(profile.format).toBe("mp4");
  });

  it('has "4k-landscape" profile with 3840x2160', () => {
    const profile = RENDER_PROFILES["4k-landscape"];
    expect(profile).toBeDefined();
    expect(profile.width).toBe(3840);
    expect(profile.height).toBe(2160);
    expect(profile.codec).toBe("h264");
    expect(profile.format).toBe("mp4");
  });

  it('has "webm-1080p" profile with vp9 codec', () => {
    const profile = RENDER_PROFILES["webm-1080p"];
    expect(profile).toBeDefined();
    expect(profile.width).toBe(1920);
    expect(profile.height).toBe(1080);
    expect(profile.codec).toBe("vp9");
    expect(profile.format).toBe("webm");
  });

  it("all profiles pass Zod validation", () => {
    for (const [name, profile] of Object.entries(RENDER_PROFILES)) {
      const result = RenderProfileSchema.safeParse(profile);
      expect(result.success, `Profile "${name}" should pass validation`).toBe(true);
    }
  });
});

describe("getProfile", () => {
  it('returns "1080p-landscape" profile by name', () => {
    const profile = getProfile("1080p-landscape");
    expect(profile.name).toBe("1080p-landscape");
    expect(profile.width).toBe(1920);
    expect(profile.height).toBe(1080);
  });

  it('returns "1080p-portrait" profile by name', () => {
    const profile = getProfile("1080p-portrait");
    expect(profile.name).toBe("1080p-portrait");
    expect(profile.width).toBe(1080);
    expect(profile.height).toBe(1920);
  });

  it('returns "4k-landscape" profile by name', () => {
    const profile = getProfile("4k-landscape");
    expect(profile.name).toBe("4k-landscape");
    expect(profile.width).toBe(3840);
    expect(profile.height).toBe(2160);
  });

  it("throws descriptive error for unknown profile name", () => {
    expect(() => getProfile("nonexistent")).toThrow(/nonexistent/);
    expect(() => getProfile("nonexistent")).toThrow(/1080p-landscape/);
  });
});

describe("listProfiles", () => {
  it("returns array with name and displayName for each profile", () => {
    const list = listProfiles();
    expect(list).toHaveLength(4);

    for (const item of list) {
      expect(item).toHaveProperty("name");
      expect(item).toHaveProperty("displayName");
      expect(typeof item.name).toBe("string");
      expect(typeof item.displayName).toBe("string");
    }
  });

  it("includes known profile names", () => {
    const list = listProfiles();
    const names = list.map((p) => p.name);

    expect(names).toContain("1080p-landscape");
    expect(names).toContain("1080p-portrait");
    expect(names).toContain("4k-landscape");
    expect(names).toContain("webm-1080p");
  });
});
