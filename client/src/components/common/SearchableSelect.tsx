import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  includeAllOption?: boolean;
  allLabel?: string;
  className?: string;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Select option',
  searchPlaceholder = 'Search district...',
  disabled = false,
  includeAllOption = false,
  allLabel = 'All Districts',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const allOptions: SelectOption[] = includeAllOption
    ? [{ value: 'all', label: allLabel }, ...options]
    : options;

  const filtered = query.trim()
    ? allOptions.filter((opt) =>
        opt.label.toLowerCase().includes(query.trim().toLowerCase())
      )
    : allOptions;

  const selectedLabel =
    allOptions.find((opt) => opt.value === value)?.label || placeholder;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm bg-white border border-[#E3E3E3] rounded-md text-left transition-colors ${
          disabled
            ? 'bg-[#F5F5F5] text-[#777777] cursor-not-allowed'
            : 'text-[#171717] hover:border-[#CFCFCF]'
        } ${isOpen ? 'border-[#C92812] ring-2 ring-[#C92812]/15' : ''}`}
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown
          className={`w-4 h-4 text-[#777777] flex-shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-40 mt-1 w-full bg-white border border-[#E3E3E3] rounded-md shadow-lg overflow-hidden">
          <div className="p-2 border-b border-[#E3E3E3] bg-[#FAF9F7]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#777777] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-[#E3E3E3] rounded-md text-[#171717] placeholder-[#777777]"
              />
            </div>
          </div>

          <ul className="max-h-60 overflow-y-auto py-1">
            {filtered.length > 0 ? (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setIsOpen(false);
                        setQuery('');
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition-colors ${
                        isSelected
                          ? 'bg-[#FBE9E6] text-[#C92812] font-semibold'
                          : 'text-[#171717] hover:bg-[#FAF9F7]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="px-3 py-4 text-center text-xs text-[#777777]">
                No matching districts found
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
