import type { AirQualityLookupResult, GuidanceApiResponse } from '../../shared/types.ts';
import { REGIONAL_AQI_SCALES } from '../constants/options.ts';
import { AqiStatusPanel } from './AqiStatusPanel.tsx';
import { SectionEmptyPrompt } from './SectionEmptyPrompt.tsx';

interface AirQualitySectionProps {
  airQuality: AirQualityLookupResult | null;
  manualAqi: number | null | undefined;
  isLookingUp: boolean;
  lookupError: string | null;
  guidance: GuidanceApiResponse | null;
  showRegionalScaleGuide: boolean;
  compact: boolean;
  onGoToOverview: () => void;
}

export function AirQualitySection({
  airQuality,
  manualAqi,
  isLookingUp,
  lookupError,
  guidance,
  showRegionalScaleGuide,
  compact,
  onGoToOverview,
}: AirQualitySectionProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
          Air-Quality Guidance &amp; Data Transparency
        </h1>
        <p className="text-sm text-[#42585A] max-w-3xl leading-relaxed">
          Review live pollutant measurements when available, understand how winter inversions trap urban smog, and compare regional AQI scales accurately.
        </p>
      </div>

      <AqiStatusPanel
        airQuality={airQuality}
        manualAqi={manualAqi}
        isLookingUp={isLookingUp}
        lookupError={lookupError}
        compact={compact}
      />

      {guidance ? (
        <section
          aria-labelledby="pollution-context-heading"
          className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
        >
          <div className={`${compact ? 'p-4' : 'p-6'} border-b border-[#E4ECEA]`}>
            <h2 id="pollution-context-heading" className="text-lg font-bold text-[#0F2426]">
              Local Pollution &amp; Winter Smog Context
            </h2>
          </div>
          <div className={`${compact ? 'p-4 space-y-4' : 'p-6 space-y-5'}`}>
            <p className="text-sm text-[#0F2426] leading-relaxed">
              {guidance.plan.pollution_context}
            </p>

            <div className="pt-4 border-t border-[#E4ECEA] space-y-2">
              <h3 className="text-sm font-semibold text-[#0F2426]">
                Data Sources &amp; Limitations
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#42585A]">
                {guidance.plan.data_limitations.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : (
        <SectionEmptyPrompt
          title="Generate tailored air-quality interpretation"
          description="Enter your city and household context on the Overview page to see how current conditions affect winter smog timing, commute exposure, and indoor air planning."
          onGoToOverview={onGoToOverview}
        />
      )}

      {showRegionalScaleGuide && (
        <section
          aria-labelledby="regional-aqi-heading"
          className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
        >
          <div className={`${compact ? 'p-4' : 'p-6'} border-b border-[#E4ECEA]`}>
            <h2 id="regional-aqi-heading" className="text-lg font-bold text-[#0F2426]">
              Regional AQI Scale Reference
            </h2>
            <p className="mt-1 text-sm text-[#42585A]">
              AQI numbers differ across national reporting agencies even for identical PM2.5 concentrations. Always note which scale a local monitor reports.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <caption className="sr-only">
                Comparison of major regional air quality index systems, ranges, and pollutants
              </caption>
              <thead>
                <tr className="bg-[#FAFDFC] border-b border-[#E4ECEA] text-xs font-semibold text-[#334E52]">
                  <th scope="col" className="py-3 px-4">
                    Index System
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Scale Range
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Tracked Pollutants
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Practical Note
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4ECEA] text-[#233B3E]">
                {REGIONAL_AQI_SCALES.map((row) => (
                  <tr key={row.system} className="hover:bg-[#FAFDFC]">
                    <th scope="row" className="py-3 px-4 font-semibold text-[#0F2426] whitespace-nowrap">
                      {row.system}
                    </th>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#334E52] whitespace-nowrap">
                      {row.scaleRange}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#42585A]">{row.primaryPollutants}</td>
                    <td className="py-3 px-4 text-xs text-[#42585A]">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
