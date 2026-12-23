import React, { useState } from 'react';
import { Check, X } from 'lucide-react';

interface YearSelectProps {
  value: number;
  onChange: (year: number) => void;
  availableYears: number[];
  className?: string;
  disabled?: boolean;
}

const CUSTOM_SENTINEL = '__custom__';

/**
 * Membership year dropdown that supports selecting any existing year
 * OR typing a custom previous/future year (1950–2100).
 */
export const YearSelect: React.FC<YearSelectProps> = ({
  value,
  onChange,
  availableYears,
  className = '',
  disabled = false,
}) => {
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customDraft, setCustomDraft] = useState(String(value));

  const sortedYears = Array.from(new Set([value, ...availableYears])).sort((a, b) => b - a);

  const commitCustomYear = () => {
    const parsed = Number(customDraft);
    if (Number.isInteger(parsed) && parsed >= 1950 && parsed <= 2100) {
      onChange(parsed);
      setIsCustomMode(false);
    }
  };

  if (isCustomMode) {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        <input
          type="number"
          min={1950}
          max={2100}
          step={1}
          autoFocus
          value={customDraft}
          onChange={(e) => setCustomDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitCustomYear();
            } else if (e.key === 'Escape') {
              setIsCustomMode(false);
            }
          }}
          placeholder="YYYY"
          className="w-full px-2.5 py-2 text-sm bg-white border border-[#C92812] rounded-md h-[38px]"
        />
        <button
          type="button"
          onClick={commitCustomYear}
          className="p-2 rounded-md bg-[#C92812] text-white hover:bg-[#A91F0D] h-[38px] flex-shrink-0"
          title="Apply year"
        >
          <Check className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setIsCustomMode(false)}
          className="p-2 rounded-md border border-[#E3E3E3] bg-white text-[#555555] hover:bg-[#F5F5F5] h-[38px] flex-shrink-0"
          title="Cancel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <select
      value={String(value)}
      disabled={disabled}
      onChange={(e) => {
        if (e.target.value === CUSTOM_SENTINEL) {
          setCustomDraft(String(value));
          setIsCustomMode(true);
        } else {
          onChange(Number(e.target.value));
        }
      }}
      className={`w-full px-3 py-2 text-sm bg-white border border-[#E3E3E3] rounded-md h-[38px] disabled:bg-[#F5F5F5] disabled:text-[#777777] ${className}`}
    >
      {sortedYears.map((yr) => (
        <option key={yr} value={yr}>
          {yr}
        </option>
      ))}
      <option value={CUSTOM_SENTINEL}>+ Other Year...</option>
    </select>
  );
};
