import { memo, useMemo, useState } from 'react';
import {
  CALCULATOR_LIMITS,
  TRANSPORT_MODE_FACTORS,
  TRANSPORT_MODE_LIST,
  calculateTransportImpact,
  validateCalculatorInput,
} from '../../shared/impactCalculator.ts';
import type { TransportModeId } from '../../shared/impactCalculator.ts';

interface ImpactCalculatorProps {
  outdoorAirSafe: boolean;
  compact?: boolean;
  initialCurrentMode?: TransportModeId;
  initialAlternativeMode?: TransportModeId;
  initialDistance?: string;
  initialTrips?: string;
}

export const ImpactCalculator = memo(function ImpactCalculator({
  outdoorAirSafe,
  compact = false,
  initialCurrentMode = 'petrol_car',
  initialAlternativeMode = 'metro_rail',
  initialDistance = '12',
  initialTrips = '10',
}: ImpactCalculatorProps) {
  const [currentMode, setCurrentMode] = useState<TransportModeId>(initialCurrentMode);
  const [alternativeMode, setAlternativeMode] = useState<TransportModeId>(initialAlternativeMode);
  const [distanceText, setDistanceText] = useState<string>(initialDistance);
  const [tripsText, setTripsText] = useState<string>(initialTrips);
  const [currentOccupancy, setCurrentOccupancy] = useState<number>(1);
  const [alternativeOccupancy, setAlternativeOccupancy] = useState<number>(2);

  const parsedInput = useMemo(() => {
    const distanceKm = distanceText.trim() === '' ? Number.NaN : Number(distanceText);
    const tripsPerWeek = tripsText.trim() === '' ? Number.NaN : Number(tripsText);
    return {
      currentMode,
      alternativeMode,
      distanceKm,
      tripsPerWeek,
      currentOccupancy,
      alternativeOccupancy,
    };
  }, [
    currentMode,
    alternativeMode,
    distanceText,
    tripsText,
    currentOccupancy,
    alternativeOccupancy,
  ]);

  const validation = useMemo(() => validateCalculatorInput(parsedInput), [parsedInput]);
  const result = useMemo(
    () => (validation.valid ? calculateTransportImpact(parsedInput, outdoorAirSafe) : null),
    [validation.valid, parsedInput, outdoorAirSafe],
  );

  const currentUsesOccupancy = TRANSPORT_MODE_FACTORS[currentMode].usesOccupancy;
  const altUsesOccupancy = TRANSPORT_MODE_FACTORS[alternativeMode].usesOccupancy;

  const handleReset = () => {
    setCurrentMode('petrol_car');
    setAlternativeMode('metro_rail');
    setDistanceText('12');
    setTripsText('10');
    setCurrentOccupancy(1);
    setAlternativeOccupancy(2);
  };

  return (
    <section
      aria-labelledby="impact-calculator-heading"
      className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
    >
      <div className={`${compact ? 'p-4' : 'p-6'} border-b border-[#E4ECEA] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3`}>
        <div className="space-y-1">
          <h2 id="impact-calculator-heading" className="text-lg font-bold text-[#0F2426]">
            Interactive Commute Emission Estimator
          </h2>
          <p className="text-sm text-[#42585A]">
            Compare estimated weekly CO2e across transportation choices using documented reference factors. All calculations run locally in your browser.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center min-h-[40px] px-3.5 py-1.5 text-xs font-medium text-[#0F2426] bg-[#EDF5F3] hover:bg-[#DFECE9] border border-[#C8D6D4] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Reset Calculator
        </button>
      </div>

      <div className={`${compact ? 'p-4 space-y-5' : 'p-6 space-y-6'}`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="calc-current-mode" className="block text-sm font-medium text-[#0F2426]">
              Current transport
            </label>
            <select
              id="calc-current-mode"
              value={currentMode}
              onChange={(e) => setCurrentMode(e.target.value as TransportModeId)}
              className="w-full min-h-[42px] px-3 py-2 text-sm text-[#0F2426] bg-white border border-[#C8D6D4] rounded-lg"
            >
              {TRANSPORT_MODE_LIST.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="calc-alt-mode" className="block text-sm font-medium text-[#0F2426]">
              Alternative transport
            </label>
            <select
              id="calc-alt-mode"
              value={alternativeMode}
              onChange={(e) => setAlternativeMode(e.target.value as TransportModeId)}
              className="w-full min-h-[42px] px-3 py-2 text-sm text-[#0F2426] bg-white border border-[#C8D6D4] rounded-lg"
            >
              {TRANSPORT_MODE_LIST.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="calc-distance-input" className="block text-sm font-medium text-[#0F2426]">
              One-way distance (km)
            </label>
            <input
              id="calc-distance-input"
              type="number"
              min={CALCULATOR_LIMITS.DISTANCE_MIN_KM}
              max={CALCULATOR_LIMITS.DISTANCE_MAX_KM}
              step="0.5"
              value={distanceText}
              onChange={(e) => setDistanceText(e.target.value)}
              aria-invalid={Boolean(validation.errors.distanceKm)}
              aria-describedby={validation.errors.distanceKm ? 'calc-distance-err' : undefined}
              className={`w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums text-[#0F2426] bg-white border rounded-lg ${
                validation.errors.distanceKm ? 'border-[#DC2626]' : 'border-[#C8D6D4]'
              }`}
            />
            {validation.errors.distanceKm && (
              <p id="calc-distance-err" role="alert" className="text-xs font-medium text-[#991B1B]">
                {validation.errors.distanceKm}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="calc-trips-input" className="block text-sm font-medium text-[#0F2426]">
              One-way trips / week
            </label>
            <input
              id="calc-trips-input"
              type="number"
              min={CALCULATOR_LIMITS.TRIPS_MIN}
              max={CALCULATOR_LIMITS.TRIPS_MAX}
              step="1"
              value={tripsText}
              onChange={(e) => setTripsText(e.target.value)}
              aria-invalid={Boolean(validation.errors.tripsPerWeek)}
              aria-describedby={validation.errors.tripsPerWeek ? 'calc-trips-err' : undefined}
              className={`w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums text-[#0F2426] bg-white border rounded-lg ${
                validation.errors.tripsPerWeek ? 'border-[#DC2626]' : 'border-[#C8D6D4]'
              }`}
            />
            {validation.errors.tripsPerWeek && (
              <p id="calc-trips-err" role="alert" className="text-xs font-medium text-[#991B1B]">
                {validation.errors.tripsPerWeek}
              </p>
            )}
          </div>
        </div>

        {(currentUsesOccupancy || altUsesOccupancy) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E4ECEA]">
            {currentUsesOccupancy && (
              <div className="space-y-1.5">
                <label htmlFor="calc-current-occupancy" className="block text-sm font-medium text-[#0F2426]">
                  Current car occupancy (people)
                </label>
                <select
                  id="calc-current-occupancy"
                  value={currentOccupancy}
                  onChange={(e) => setCurrentOccupancy(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums text-[#0F2426] bg-white border border-[#C8D6D4] rounded-lg"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'person (solo)' : 'people (carpool)'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {altUsesOccupancy && (
              <div className="space-y-1.5">
                <label htmlFor="calc-alt-occupancy" className="block text-sm font-medium text-[#0F2426]">
                  Alternative car occupancy (people)
                </label>
                <select
                  id="calc-alt-occupancy"
                  value={alternativeOccupancy}
                  onChange={(e) => setAlternativeOccupancy(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums text-[#0F2426] bg-white border border-[#C8D6D4] rounded-lg"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'person (solo)' : 'people (carpool)'}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {result && (
          <div aria-live="polite" className="space-y-4 pt-3 border-t border-[#E4ECEA]">
            {result.exposureCaution && (
              <div
                role="status"
                className="p-3.5 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] text-sm text-[#7C2D12]"
              >
                {result.exposureCaution}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#E4ECEA] border border-[#E4ECEA] rounded-lg overflow-hidden">
              <div className="bg-[#FAFDFC] p-3.5">
                <p className="text-xs text-[#42585A]">Current estimate / week</p>
                <p className="mt-1 font-mono tabular-nums text-lg font-bold text-[#0F2426]">
                  {result.currentWeeklyKgCo2e} kg CO2e
                </p>
              </div>
              <div className="bg-[#FAFDFC] p-3.5">
                <p className="text-xs text-[#42585A]">Alternative estimate / week</p>
                <p className="mt-1 font-mono tabular-nums text-lg font-bold text-[#0F2426]">
                  {result.alternativeWeeklyKgCo2e} kg CO2e
                </p>
              </div>
              <div className="bg-[#FAFDFC] p-3.5">
                <p className="text-xs text-[#42585A]">Estimated weekly difference</p>
                <p
                  className={`mt-1 font-mono tabular-nums text-lg font-bold ${
                    result.direction === 'reduction'
                      ? 'text-[#166534]'
                      : result.direction === 'increase'
                        ? 'text-[#991B1B]'
                        : 'text-[#0F2426]'
                  }`}
                >
                  {result.direction === 'reduction'
                    ? `-${result.weeklyDifferenceKgCo2e} kg CO2e`
                    : result.direction === 'increase'
                      ? `+${Math.abs(result.weeklyDifferenceKgCo2e)} kg CO2e`
                      : '0 kg CO2e'}
                </p>
                <p className="text-xs text-[#42585A] mt-0.5 font-mono tabular-nums">
                  {result.percentageReduction !== null
                    ? result.direction === 'reduction'
                      ? `${result.percentageReduction}% lower`
                      : result.direction === 'increase'
                        ? `${Math.abs(result.percentageReduction)}% higher`
                        : '0% change'
                    : 'N/A (0 kg baseline)'}
                </p>
              </div>
              <div className="bg-[#FAFDFC] p-3.5">
                <p className="text-xs text-[#42585A]">4-week illustrative change</p>
                <p className="mt-1 font-mono tabular-nums text-lg font-bold text-[#0F2426]">
                  {result.fourWeekDifferenceKgCo2e > 0
                    ? `-${result.fourWeekDifferenceKgCo2e} kg CO2e`
                    : result.fourWeekDifferenceKgCo2e < 0
                      ? `+${Math.abs(result.fourWeekDifferenceKgCo2e)} kg CO2e`
                      : '0 kg CO2e'}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#42585A] leading-relaxed">
              <p>
                <span className="font-semibold text-[#0F2426]">Calculation: </span>
                <span className="font-mono tabular-nums">{result.formulaExplanation}</span>
              </p>
              <p>
                <span className="font-semibold text-[#0F2426]">Reference source: </span>
                <span>{result.source}</span>
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E4ECEA]">
                <div>
                  <p className="font-semibold text-[#0F2426]">Assumptions</p>
                  <ul className="mt-1 list-disc pl-4 space-y-1">
                    {result.assumptions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#0F2426]">Limitations</p>
                  <ul className="mt-1 list-disc pl-4 space-y-1">
                    {result.limitations.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
});
