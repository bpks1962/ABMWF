import React from 'react';
import { BrandMark } from './BrandMark';

interface OfficialLetterheadProps {
  subtitle?: string;
  className?: string;
  showDivider?: boolean;
}

/**
 * Official ABMWF Letterhead Component for print reports.
 * Uses the temporary ABMWF text-based placeholder until an official logo is provided.
 */
export const OfficialLetterhead: React.FC<OfficialLetterheadProps> = ({
  subtitle,
  className = '',
  showDivider = true,
}) => {
  return (
    <div className={`w-full select-none ${className}`}>
      <div className="flex items-center justify-center gap-4 sm:gap-6 py-2">
        <BrandMark size="lg" className="w-16 h-16 text-xs rounded-xl" />

        <div className="w-[1.5px] h-14 bg-[#171717] flex-shrink-0" />

        <div className="text-center flex-1">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717] tracking-tight leading-tight">
            All Bengal Municipal Workmens Federation
          </h1>
          <p className="text-xs sm:text-sm font-bold text-[#C92812] mt-0.5 tracking-wide">
            ABMWF — West Bengal
          </p>
          {subtitle && (
            <p className="text-xs font-medium text-[#555555] mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>

      {showDivider && <div className="w-full border-b-2 border-[#C92812] mt-2 mb-4" />}
    </div>
  );
};
