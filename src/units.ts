import type { Dimensions, Unit } from "./types.js";

export const INCH_TO_CM = 2.54;

export function convertUnit(value: number, from: Unit, to: Unit): number {
  if (from === to) return value;
  return from === "in" ? value * INCH_TO_CM : value / INCH_TO_CM;
}

export function toCentimeters(value: number, unit: Unit): number {
  return convertUnit(value, unit, "cm");
}

export function normalizeDimensions(
  dimensions: Dimensions,
  unit: Unit,
): Dimensions {
  return {
    length: toCentimeters(dimensions.length, unit),
    width: toCentimeters(dimensions.width, unit),
    height: toCentimeters(dimensions.height, unit),
  };
}

export const dimensionsToCentimeters = normalizeDimensions;

export function formatDimensions(
  dimensions: [number, number, number],
  suffix = "cm",
): string {
  return `${dimensions.map((value) => Number(value.toFixed(1))).join(" x ")} ${suffix}`;
}
