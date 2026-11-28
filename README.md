# CabinFit Fit Engine

A TypeScript library for checking a packed bag against cabin baggage limits. Extracted from the engine used by [GetCabinFit](https://getcabinfit.com/). It runs in Node.js and in browser bundles without runtime dependencies.

## Install

```sh
npm install https://github.com/mehmethamzaozer/cabinfit-fit-engine/releases/download/v0.1.0/cabinfit-fit-engine-0.1.0.tgz
```

## Check a bag

```ts
import { checkBagFit } from "cabinfit-fit-engine";

const result = checkBagFit({
  bag: { length: 30, width: 40, height: 20 },
  limit: { length: 40, width: 30, height: 20 },
});

console.log(result.status);           // "fits"
console.log(result.bestOrientation);  // [40, 30, 20]
```

- Per-edge checks try all six axis-aligned orientations. Use `limit: { linearCm: 115 }` for a length-plus-width-plus-height limit.
- Limits are always in centimeters. Bag measurements default to centimeters. Pass `unit: "in"` for inch measurements.
- The result gives a verdict and, when available, the best orientation and spare or excess centimeters. The input limit comes from your application. Check allowance, weight, and ticket conditions with the airline before travel.

## Contribute

Use Node.js 22 or later for development. Run `npm ci`, `npm test`, and `npm run build` from the project root. For a reported mismatch, include the bag measurements, units, rule limits, and expected result. Use synthetic measurements in examples.

Released under the [MIT License](LICENSE).
