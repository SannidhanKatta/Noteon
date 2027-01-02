import { expect, test } from "vitest";
import { iconOf } from "../lib/icons";

test("icons saved as codes by the first version come back as emoji", () => {
  expect(iconOf("1f4a5")).toBe("💥");
  expect(iconOf("269c-fe0f")).toBe("⚜️");
  expect(iconOf("0031-fe0f-20e3")).toBe("1️⃣");
  expect(iconOf("1f468-200d-1f469-200d-1f467")).toBe("👨‍👩‍👧");
});

test("emoji, nothing, and impossible codes are safe", () => {
  expect(iconOf("👋")).toBe("👋");
  expect(iconOf("❤️")).toBe("❤️");
  expect(iconOf(undefined)).toBeUndefined();
  expect(iconOf("ffffff")).toBeUndefined();
});
