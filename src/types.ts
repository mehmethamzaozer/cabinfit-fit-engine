export type Unit = "cm" | "in";

export type IncludedStatus =
  | "included"
  | "not_included"
  | "conditional"
  | "varies"
  | "unknown";

export type Dimensions = {
  length: number;
  width: number;
  height: number;
};

export type RuleDimensionLimit = Partial<Dimensions> & {
  linearCm?: number;
  dimensionMeasurement?: "excludes_handles_wheels";
};

export type FitStatus = "fits" | "tight" | "does_not_fit" | "unknown";

export type FitType = "comfortable" | "exact" | "tight";

export type FitResult = {
  status: FitStatus;
  reason?: "measurement_scope";
  fitType?: FitType;
  bestOrientation?: [number, number, number];
  exceededByCm?: Dimensions;
  linearExceededByCm?: number;
  linearMarginCm?: number;
  marginCm?: Dimensions;
  explanation: string;
  disclaimer: string;
};
