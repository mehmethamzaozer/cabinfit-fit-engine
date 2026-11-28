import type { Dimensions, FitResult, IncludedStatus, Unit, RuleDimensionLimit } from "./types.js";
import { formatDimensions, normalizeDimensions } from "./units.js";

const DISCLAIMER =
  "This is a dimensional check, not a guarantee of acceptance. Airline staff, fare type, aircraft, packing, and updated rules may affect the final decision.";
const CONDITIONAL_RULE_MESSAGE =
  "This airline's rules may depend on fare type, route, aircraft, or ticket conditions. Verify your ticket and the official airline page before travel.";

export type FitInput = {
  bag: Dimensions;
  limit: RuleDimensionLimit;
  unit?: Unit;
  includedStatus?: IncludedStatus;
  conditional?: boolean;
};

type EvaluatedOrientation = {
  orientation: [number, number, number];
  margin: [number, number, number];
  exceeded: [number, number, number];
  fits: boolean;
};

export type RotationCheck = {
  fits: boolean;
  bestOrientation?: [number, number, number];
  marginCm?: Dimensions;
  exceededByCm?: Dimensions;
};

export function getDimensionPermutations(
  dimensions: [number, number, number],
): [number, number, number][] {
  const [a, b, c] = dimensions;
  return [
    [a, b, c],
    [a, c, b],
    [b, a, c],
    [b, c, a],
    [c, a, b],
    [c, b, a],
  ];
}

function round(value: number): number {
  return Number(value.toFixed(2));
}

function evaluateOrientations(
  bag: Dimensions,
  limit: Dimensions,
): EvaluatedOrientation[] {
  const normalizedBag: [number, number, number] = [
    bag.length,
    bag.width,
    bag.height,
  ];
  const normalizedLimit: [number, number, number] = [
    limit.length,
    limit.width,
    limit.height,
  ];

  return getDimensionPermutations(normalizedBag).map((orientation) => {
    const margin = orientation.map((value, index) =>
      round(normalizedLimit[index] - value),
    ) as [number, number, number];
    const exceeded = margin.map((value) => round(Math.max(0, -value))) as [
      number,
      number,
      number,
    ];

    return {
      orientation,
      margin,
      exceeded,
      fits: margin.every((value) => value >= 0),
    };
  });
}

function toDimensionsTuple(tuple: [number, number, number]): Dimensions {
  return {
    length: tuple[0],
    width: tuple[1],
    height: tuple[2],
  };
}

export function canFitWithRotation(
  bag: Dimensions,
  limit: Dimensions,
): boolean {
  return evaluateOrientations(bag, limit).some((item) => item.fits);
}

export function calculateOverLimit(
  bag: Dimensions,
  limit: Dimensions,
): Dimensions {
  const bestFailure = evaluateOrientations(bag, limit).sort((a, b) => {
    const totalA = a.exceeded.reduce((sum, value) => sum + value, 0);
    const totalB = b.exceeded.reduce((sum, value) => sum + value, 0);
    return totalA - totalB || Math.max(...a.exceeded) - Math.max(...b.exceeded);
  })[0];

  return toDimensionsTuple(bestFailure.exceeded);
}

export function checkBagFit({
  bag,
  limit,
  unit = "cm",
  includedStatus,
  conditional,
}: FitInput): FitResult {
  const limitValues = [limit.length, limit.width, limit.height];
  const bagValues = [bag.length, bag.width, bag.height];

  if (bagValues.every((value) => Number.isFinite(value) && value > 0) && limit.linearCm) {
    const bagCm = normalizeDimensions(bag, unit);
    const total = round(bagCm.length + bagCm.width + bagCm.height);
    const margin = round(limit.linearCm - total);
    const exceeded = round(Math.max(0, -margin));

    if (exceeded > 0) {
      return {
        status: "does_not_fit",
        linearExceededByCm: exceeded,
        linearMarginCm: margin,
        explanation: `The packed dimensions total ${total} cm, which exceeds the published ${limit.linearCm} cm linear limit by ${exceeded} cm.`,
        disclaimer: DISCLAIMER,
      };
    }

    return {
      status: margin === 0 ? "fits" : margin <= 1 ? "tight" : "fits",
      fitType: margin === 0 ? "exact" : margin <= 1 ? "tight" : "comfortable",
      linearMarginCm: margin,
      explanation: `The packed dimensions total ${total} cm, within the published ${limit.linearCm} cm linear limit.`,
      disclaimer: DISCLAIMER,
    };
  }

  if (
    limitValues.some((value) => value == null || value <= 0) ||
    bagValues.some((value) => !Number.isFinite(value) || value <= 0)
  ) {
    return {
      status: "unknown",
      explanation: CONDITIONAL_RULE_MESSAGE,
      disclaimer: DISCLAIMER,
    };
  }

  const bagCm = normalizeDimensions(bag, unit);
  const normalizedLimit = {
    length: limit.length as number,
    width: limit.width as number,
    height: limit.height as number,
  };
  const evaluated = evaluateOrientations(bagCm, normalizedLimit);

  const validFits = evaluated
    .filter((item) => item.fits)
    .sort((a, b) => {
      const aMinimum = Math.min(...a.margin);
      const bMinimum = Math.min(...b.margin);
      return bMinimum - aMinimum ||
        b.margin.reduce((sum, value) => sum + value, 0) -
          a.margin.reduce((sum, value) => sum + value, 0);
    });

  if (validFits.length > 0) {
    const best = validFits[0];
    const minimumMargin = Math.min(...best.margin);
    const isExactFit = minimumMargin === 0;
    const status = isExactFit ? "fits" : minimumMargin <= 1 ? "tight" : "fits";
    const fitType = isExactFit
      ? "exact"
      : minimumMargin <= 1
        ? "tight"
        : "comfortable";

    if (
      conditional ||
      includedStatus === "conditional" ||
      includedStatus === "varies" ||
      includedStatus === "unknown"
    ) {
      return {
        status: "unknown",
        fitType,
        bestOrientation: best.orientation.map(round) as [number, number, number],
        marginCm: {
          length: best.margin[0],
          width: best.margin[1],
          height: best.margin[2],
        },
        explanation: `Your dimensions fit the listed size in the ${formatDimensions(best.orientation)} orientation, but allowance may depend on fare conditions.`,
        disclaimer: DISCLAIMER,
      };
    }

    return {
      status,
      fitType,
      bestOrientation: best.orientation.map(round) as [number, number, number],
      marginCm: {
        length: best.margin[0],
        width: best.margin[1],
        height: best.margin[2],
      },
      explanation:
        fitType === "exact"
          ? `Your bag fits the published dimensions in the ${formatDimensions(best.orientation)} orientation.`
          : fitType === "tight"
          ? `Your bag appears to fit in the ${formatDimensions(best.orientation)} orientation, but at least one edge has 1 cm or less spare.`
          : `Your bag appears to fit the published dimensions in the ${formatDimensions(best.orientation)} orientation.`,
      disclaimer: DISCLAIMER,
    };
  }

  // Inputs are outside measurements. A body-only limit cannot prove rejection
  // when protrusions are not measured separately. Never add 5 cm to every edge.
  if (limit.dimensionMeasurement === "excludes_handles_wheels") {
    return {
      status: "unknown",
      reason: "measurement_scope",
      explanation: "The airline excludes handles and wheels from its published dimensions. Check the bag body and the airline's separate wheel condition before treating the outside measurement as oversized.",
      disclaimer: DISCLAIMER,
    };
  }

  const bestFailure = evaluated.sort((a, b) => {
    const totalA = a.exceeded.reduce((sum, value) => sum + value, 0);
    const totalB = b.exceeded.reduce((sum, value) => sum + value, 0);
    return totalA - totalB || Math.max(...a.exceeded) - Math.max(...b.exceeded);
  })[0];

  const exceededLabels = ["length", "width", "height"]
    .map((label, index) =>
      bestFailure.exceeded[index] > 0
        ? `${label} by ${bestFailure.exceeded[index]} cm`
        : null,
    )
    .filter(Boolean)
    .join(", ");

  return {
    status: "does_not_fit",
    bestOrientation: bestFailure.orientation.map(round) as [
      number,
      number,
      number,
    ],
    exceededByCm: {
      length: bestFailure.exceeded[0],
      width: bestFailure.exceeded[1],
      height: bestFailure.exceeded[2],
    },
    marginCm: {
      length: bestFailure.margin[0],
      width: bestFailure.margin[1],
      height: bestFailure.margin[2],
    },
    explanation: `The closest orientation is ${formatDimensions(bestFailure.orientation)}, but it exceeds the published ${exceededLabels}.`,
    disclaimer: DISCLAIMER,
  };
}
