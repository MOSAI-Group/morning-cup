import { describe, expect, it } from "vitest";
import { sharePathFor } from "./share-image";

describe("sharePathFor", () => {
  it("puts the share image beside the headshot", () => {
    expect(sharePathFor("abc/headshot-123.jpg")).toBe("abc/headshot-123-share.jpg");
    expect(sharePathFor("abc/headshot-import.png")).toBe("abc/headshot-import-share.jpg");
  });
  it("handles a path with no extension", () => {
    expect(sharePathFor("abc/headshot-import")).toBe("abc/headshot-import-share.jpg");
  });
});
