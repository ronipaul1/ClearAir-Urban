import { memo } from 'react';
import type { AirQualityLookupResult, AqiClassification } from '../../shared/types.ts';
import { classifyUsAqi } from '../../shared/validation.ts';
import { AQI_BAND_STYLES } from '../constants/options.ts';

interface AqiStatusPanelProps {
  airQuality: AirQualityLookupResult | null;
  manualAqi: number | null | undefined;
  isLookingUp: boolean;
  lookupError: string | null;
  compact?: boolean;
}

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AqiStatusPanel = memo(function AqiStatusPanel({
  airQuality,
  manualAqi,
  isLookingUp,
  lookupError,
  compact = false,
}: AqiStatusPanelProps) {
  let effectiveValue: number | null = null;
  let sourceSummary = 'No AQI reading entered yet';

  if (typeof manualAqi === 'number' && Number.isFinite(manualAqi)) {
    effectiveValue = manualAqi;
    sourceSummary = 'Manual AQI entry (user-provided, US EPA scale)';
  } else if (airQuality?.status === 'available' && airQuality.usAqi !== null) {
    effectiveValue = Math.round(airQuality.usAqi);
    sourceSummary = `${airQuality.source} · ${airQuality.resolvedLocation}`;
  } else if (airQuality?.status === 'unavailable') {
    sourceSummary = `Live data unavailable · ${airQuality.source}`;
  }

  const classification: AqiClassification = classifyUsAqi(effectiveValue);
  const style = AQI_BAND_STYLES[classification.band];

  return (
    <section
      aria-labelledby="aqi-status-heading"
      className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
    >
      <div className={`${compact ? 'p-4' : 'p-6'} border-b border-[#E4ECEA] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4`}>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#42585A]">
            <span className="font-medium text-[#0F2426]">Air-Quality Status</span>
            <span aria-hidden="true">·</span>
            <span>{sourceSummary}</span>
          </div>
          <h2 id="aqi-status-heading" className="text-xl font-bold text-[#0F2426]">
            {effectiveValue !== null ? (
              <span className="inline-flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono tabular-nums text-2xl">US AQI {effectiveValue}</span>
                <span className={`text-base font-semibold ${style.textClass}`}>
                  {classification.label}
                </span>
              </span>
            ) : (
              <span>{isLookingUp ? 'Checking live air-quality data...' : 'Awaiting AQI data'}</span>
            )}
          </h2>
          <p className={`text-xs font-medium ${style.textClass}`}>
            {style.severityText} · {classification.rangeLabel}
          </p>
        </div>

        <div className="text-xs text-[#42585A] sm:text-right space-y-1 shrink-0">
          <p className="font-medium text-[#0F2426]">
            Outdoor ventilation:{' '}
            <span className={classification.ventilationSafe ? 'text-[#166534]' : 'text-[#991B1B]'}>
              {effectiveValue === null
                ? 'Verify local AQI first'
                : classification.ventilationSafe
                  ? 'Generally suitable briefly'
                  : 'Keep windows closed'}
            </span>
          </p>
          <p className="font-medium text-[#0F2426]">
            Outdoor exercise:{' '}
            <span className={classification.outdoorExerciseSafe ? 'text-[#166534]' : 'text-[#991B1B]'}>
              {effectiveValue === null
                ? 'Verify local AQI first'
                : classification.outdoorExerciseSafe
                  ? 'Normal precautions'
                  : 'Move indoors or reduce'}
            </span>
          </p>
        </div>
      </div>

      <div className={`${compact ? 'p-4' : 'p-6'} space-y-4`}>
        <p className="text-sm text-[#233B3E] leading-relaxed">{classification.shortGuidance}</p>

        {lookupError && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
          >
            {lookupError}
          </div>
        )}

        {airQuality?.status === 'unavailable' && (
          <div
            role="status"
            className="p-3.5 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] text-sm text-[#7C2D12] space-y-1"
          >
            <p className="font-semibold">Live air-quality data is currently unavailable</p>
            <p>{airQuality.reason}</p>
            <p className="text-xs text-[#9A3412] font-mono tabular-nums">
              Checked at {formatTimestamp(airQuality.fetchedAt)} · No simulated readings are shown.
            </p>
          </div>
        )}

        {airQuality?.status === 'available' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#E4ECEA] border border-[#E4ECEA] rounded-lg overflow-hidden">
              <div className="bg-[#FAFDFC] p-3">
                <p className="text-xs text-[#42585A]">PM2.5</p>
                <p className="mt-1 font-mono tabular-nums text-base font-semibold text-[#0F2426]">
                  {airQuality.pm25 !== null ? `${airQuality.pm25} ${airQuality.units.pm25}` : 'N/A'}
                </p>
              </div>
              <div className="bg-[#FAFDFC] p-3">
                <p className="text-xs text-[#42585A]">PM10</p>
                <p className="mt-1 font-mono tabular-nums text-base font-semibold text-[#0F2426]">
                  {airQuality.pm10 !== null ? `${airQuality.pm10} ${airQuality.units.pm10}` : 'N/A'}
                </p>
              </div>
              <div className="bg-[#FAFDFC] p-3">
                <p className="text-xs text-[#42585A]">NO2</p>
                <p className="mt-1 font-mono tabular-nums text-base font-semibold text-[#0F2426]">
                  {airQuality.nitrogenDioxide !== null
                    ? `${airQuality.nitrogenDioxide} ${airQuality.units.nitrogenDioxide}`
                    : 'N/A'}
                </p>
              </div>
              <div className="bg-[#FAFDFC] p-3">
                <p className="text-xs text-[#42585A]">European AQI</p>
                <p className="mt-1 font-mono tabular-nums text-base font-semibold text-[#0F2426]">
                  {airQuality.europeanAqi !== null ? `${Math.round(airQuality.europeanAqi)} EAQI` : 'N/A'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#42585A]">
              <span className="font-mono tabular-nums">
                Observed: {airQuality.observedAt} ({airQuality.timezone})
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Fetched: {formatTimestamp(airQuality.fetchedAt)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Source: {airQuality.source} (model-derived estimate, not a direct street monitoring station)
              </span>
            </div>
            <p className="text-xs text-[#42585A] leading-relaxed">
              {airQuality.regionalScaleNote}
            </p>
          </div>
        )}
      </div>
    </section>
  );
});
