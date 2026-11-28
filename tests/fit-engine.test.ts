import { describe, expect, it } from "vitest";
import {
  calculateOverLimit,
  convertUnit,
  normalizeDimensions,
  canFitWithRotation,
  checkBagFit,
  getDimensionPermutations,
} from "../src/index.js";

describe("fit engine", () => {
  it("tries all six orientations", () => {
    expect(getDimensionPermutations([1, 2, 3])).toHaveLength(6);
  });

  it("fits a bag under the limit with comfortable margin", () => {
    const result = checkBagFit({
      bag: { length: 38, width: 28, height: 18 },
      limit: { length: 40, width: 30, height: 20 },
    });

    expect(result.status).toBe("fits");
    expect(result.fitType).toBe("comfortable");
  });

  it("keeps exact-limit bags as fits with exact state", () => {
    const result = checkBagFit({
      bag: { length: 40, width: 30, height: 20 },
      limit: { length: 40, width: 30, height: 20 },
    });

    expect(result.status).toBe("fits");
    expect(result.fitType).toBe("exact");
    expect(result.explanation).toContain("fits the published dimensions");
  });

  it("fits a rotated exact-match bag", () => {
    const result = checkBagFit({
      bag: { length: 30, width: 40, height: 20 },
      limit: { length: 40, width: 30, height: 20 },
    });

    expect(result.status).toBe("fits");
    expect(result.fitType).toBe("exact");
    expect(result.bestOrientation).toEqual([40, 30, 20]);
  });

  it("exposes a reusable rotation helper", () => {
    expect(
      canFitWithRotation(
        { length: 30, width: 40, height: 20 },
        { length: 40, width: 30, height: 20 },
      ),
    ).toBe(true);
  });

  it("converts inches to centimeters", () => {
    const result = checkBagFit({
      bag: { length: 22, width: 14, height: 9 },
      limit: { length: 56, width: 36, height: 23 },
      unit: "in",
    });

    expect(["fits", "tight"]).toContain(result.status);
    expect(convertUnit(10, "in", "cm")).toBeCloseTo(25.4);
    expect(normalizeDimensions({ length: 1, width: 2, height: 3 }, "in")).toEqual({
      length: 2.54,
      width: 5.08,
      height: 7.62,
    });
  });

  it("reports the closest failed orientation", () => {
    const result = checkBagFit({
      bag: { length: 46, width: 36, height: 21 },
      limit: { length: 45, width: 36, height: 20 },
    });

    expect(result.status).toBe("does_not_fit");
    expect(result.exceededByCm).toEqual({
      length: 1,
      width: 0,
      height: 1,
    });
    expect(
      calculateOverLimit(
        { length: 46, width: 36, height: 21 },
        { length: 45, width: 36, height: 20 },
      ),
    ).toEqual({
      length: 1,
      width: 0,
      height: 1,
    });
  });

  it("returns unknown for incomplete limits", () => {
    const result = checkBagFit({
      bag: { length: 40, width: 30, height: 20 },
      limit: { length: 40, width: 30 },
    });

    expect(result.status).toBe("unknown");
    expect(result.explanation).toContain("fare type");
  });

  it("evaluates total-linear limits without inventing fixed edges", () => {
    const fitting = checkBagFit({
      bag: { length: 55, width: 35, height: 25 },
      limit: { linearCm: 115 },
    });
    const oversized = checkBagFit({
      bag: { length: 55, width: 40, height: 25 },
      limit: { linearCm: 115 },
    });

    expect(fitting.status).toBe("fits");
    expect(fitting.fitType).toBe("exact");
    expect(fitting.linearMarginCm).toBe(0);
    expect(oversized.status).toBe("does_not_fit");
    expect(oversized.linearExceededByCm).toBe(5);
  });

  it("returns unknown for missing or invalid bag dimensions", () => {
    const result = checkBagFit({
      bag: { length: 40, width: 0, height: 20 },
      limit: { length: 40, width: 30, height: 20 },
    });

    expect(result.status).toBe("unknown");
    expect(result.explanation).toContain("Verify your ticket");
  });

  it("returns check fare conditions for conditional rules even when dimensions fit", () => {
    const result = checkBagFit({
      bag: { length: 40, width: 30, height: 20 },
      limit: { length: 55, width: 40, height: 23 },
      includedStatus: "conditional",
    });

    expect(result.status).toBe("unknown");
    expect(result.explanation).toContain("allowance may depend on fare conditions");
  });

  it("keeps normal fit behavior for included rules", () => {
    const result = checkBagFit({
      bag: { length: 40, width: 30, height: 20 },
      limit: { length: 55, width: 40, height: 23 },
      includedStatus: "included",
    });

    expect(result.status).toBe("fits");
  });
});
