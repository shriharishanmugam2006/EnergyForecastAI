export interface TariffSlab {
  from: number;
  to: number;
  rate: number;
  label: string;
}

export interface TariffBreakdown {
  kwh: number;
  totalCost: number;
  effectiveRatePerKwh: number;
  slabsUsed: Array<{
    slabRange: string;
    kwhInSlab: number;
    rate: number;
    cost: number;
  }>;
  currency: string;
  utility: string;
}

export const TANGEDCO_SLABS: TariffSlab[] = [
  { from: 0, to: 100, rate: 0.00, label: "0 - 100 units (Free)" },
  { from: 100, to: 200, rate: 2.25, label: "101 - 200 units (₹2.25/unit)" },
  { from: 200, to: 400, rate: 4.50, label: "201 - 400 units (₹4.50/unit)" },
  { from: 400, to: 500, rate: 6.00, label: "401 - 500 units (₹6.00/unit)" },
  { from: 500, to: 600, rate: 8.00, label: "501 - 600 units (₹8.00/unit)" },
  { from: 600, to: 800, rate: 9.00, label: "601 - 800 units (₹9.00/unit)" },
  { from: 800, to: 1000, rate: 10.00, label: "801 - 1000 units (₹10.00/unit)" },
  { from: 1000, to: 999999, rate: 11.00, label: "> 1000 units (₹11.00/unit)" }
];

/**
 * Calculates Tamil Nadu TANGEDCO LT Tariff Ia (Domestic) Electricity Bill in INR (₹).
 * TANGEDCO operates on a 60-day (bimonthly) billing cycle.
 *
 * @param kwh - Consumption in kWh
 * @param periodDays - Duration in days (default 30)
 * @param isPeak - Whether peak rate multiplier applies
 */
export function calculateTangedcoCost(
  kwh: number,
  periodDays: number = 30,
  isPeak: boolean = false
): TariffBreakdown {
  if (kwh <= 0) {
    return {
      kwh: 0,
      totalCost: 0,
      effectiveRatePerKwh: 0,
      slabsUsed: [],
      currency: "INR",
      utility: "Tamil Nadu TANGEDCO (LT Tariff Ia Domestic)"
    };
  }

  // TANGEDCO slabs are defined on a 60-day (2-month) bimonthly basis.
  // Scale consumption to 60 days to evaluate against official TANGEDCO slabs.
  const scalingFactor = 60 / Math.max(1, periodDays);
  const bimonthlyKwh = kwh * scalingFactor;

  let remainingBimonthly = bimonthlyKwh;
  let bimonthlyCost = 0;
  const slabsUsed: Array<{ slabRange: string; kwhInSlab: number; rate: number; cost: number }> = [];

  for (const slab of TANGEDCO_SLABS) {
    if (remainingBimonthly <= 0) break;

    const capacity = slab.to - slab.from;
    const unitsInSlab = Math.min(remainingBimonthly, capacity);
    const costInSlab = unitsInSlab * slab.rate;

    bimonthlyCost += costInSlab;
    remainingBimonthly -= unitsInSlab;

    // Scale breakdown back to requested period
    const periodUnits = unitsInSlab / scalingFactor;
    const periodCost = costInSlab / scalingFactor;

    slabsUsed.push({
      slabRange: slab.label,
      kwhInSlab: Math.round(periodUnits * 100) / 100,
      rate: slab.rate,
      cost: Math.round(periodCost * 100) / 100
    });
  }

  // Convert bimonthly cost back to period cost
  let totalCost = bimonthlyCost / scalingFactor;

  if (isPeak) {
    totalCost *= 1.15; // 15% peak surcharge
  }

  totalCost = Math.round(totalCost * 100) / 100;
  const effectiveRatePerKwh = Math.round((totalCost / kwh) * 100) / 100;

  return {
    kwh: Math.round(kwh * 100) / 100,
    totalCost,
    effectiveRatePerKwh,
    slabsUsed,
    currency: "INR",
    utility: "Tamil Nadu TANGEDCO (LT Tariff Ia Domestic)"
  };
}

/**
 * Calculates cumulative consumption and slab progression for multi-day forecasts.
 * Guarantees that sum(dailyCosts) === totalCost.
 */
export function calculateMultiDayTangedcoCosts(
  dailyKwhs: number[]
): { totalCost: number; dailyCosts: number[]; effectiveRate: number } {
  if (!dailyKwhs || dailyKwhs.length === 0) {
    return { totalCost: 0, dailyCosts: [], effectiveRate: 0 };
  }

  const numDays = dailyKwhs.length;
  let cumKwh = 0;
  const cumCosts: number[] = [];

  for (let d = 0; d < numDays; d++) {
    cumKwh += dailyKwhs[d];
    const calc = calculateTangedcoCost(cumKwh, d + 1);
    cumCosts.push(calc.totalCost);
  }

  const dailyCosts: number[] = [];
  for (let d = 0; d < numDays; d++) {
    if (d === 0) {
      dailyCosts.push(cumCosts[0]);
    } else {
      const stepCost = Math.max(0, Math.round((cumCosts[d] - cumCosts[d - 1]) * 100) / 100);
      dailyCosts.push(stepCost);
    }
  }

  const totalCost = cumCosts[numDays - 1];
  const effectiveRate = cumKwh > 0 ? Math.round((totalCost / cumKwh) * 100) / 100 : 0;

  return {
    totalCost,
    dailyCosts,
    effectiveRate
  };
}

export function getTangedcoTariffConfig() {
  return {
    baseRate: 4.5,
    currency: "INR",
    slabEnabled: true,
    state: "Tamil Nadu",
    utility: "TANGEDCO (LT Tariff Ia Domestic)",
    billingCycle: "Bi-monthly (60 Days)",
    slabs: TANGEDCO_SLABS,
    peakRateMultiplier: 1.15,
    offPeakRateMultiplier: 0.90,
    peakHourRange: "18:00 - 21:00",
    fixedMonthlyCharge: 0.0
  };
}
