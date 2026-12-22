import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Displays the official ABMWF logo from client/public/logo.png.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-7 h-7 p-0.5 rounded-full border-[#C92812]/30 bg-[#FBE9E6]',
    md: 'w-10 h-10 p-1 rounded-lg border-[#E3E3E3] bg-white shadow-2xs',
    lg: 'w-20 h-20 p-2 rounded-2xl border-[#E3E3E3] bg-white shadow-sm',
  }[size];

  return (
    <div
      className={`border flex items-center justify-center flex-shrink-0 overflow-hidden ${sizeClasses} ${className}`}
    >
      <img
        src="/logo.png"
        alt="ABMWF Logo"
        className="w-full h-full object-contain"
      />
    </div>
  );
};
