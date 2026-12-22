import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  dashboardService,
  districtService,
  DistrictCommitteeOverviewItem,
} from '../services/api';
import { useToast } from '../context/ToastContext';
import { SearchableSelect } from '../components/common/SearchableSelect';
import { DistrictCommitteeModal } from '../components/abmwf/DistrictCommitteeModal';
import {
  formatDateDDMMYYYY,
  getCurrentYear,
  toTelHref,
} from '../utils/formatters';
import {
  Users,
  Search,
  RotateCcw,
  Eye,
  Pencil,
  Plus,
  Phone,
  Loader2,
  Calendar,
} from 'lucide-react';

export const DistrictCommitteesPage: React.FC = () => {
  const { error } = useToast();
  const currentYear = getCurrentYear();

  const [availableYears, setAvailableYears] = useState<number[]>(() => {
    const yrs: number[] = [];
    for (let y = currentYear + 2; y >= currentYear - 5; y -= 1) yrs.push(y);
    return yrs;
  });

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('all');
  const [searchInput, setSearchInput] = useState<string>('');

  const [items, setItems] = useState<DistrictCommitteeOverviewItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    open: boolean;
    districtId: string;
    districtName: string;
    editMode: boolean;
  }>({ open: false, districtId: '', districtName: '', editMode: false });

  useEffect(() => {
    const loadYears = async () => {
      try {
        const res = await dashboardService.getStats({ year: currentYear });
        if (res.data.availableYears?.length) {
          setAvailableYears(res.data.availableYears);
        }
      } catch {
        // Non-critical fallback to default year window
      }
    };
    loadYears();
  }, [currentYear]);

  const fetchCommittees = useCallback(async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await districtService.getAllCommittees(selectedYear);
      setItems(res.data || []);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to load district committees.';
      setLoadError(msg);
      error(msg);
    } finally {
      setIsLoading(false);
    }
  }, [selectedYear, error]);

  useEffect(() => {
    fetchCommittees();
  }, [fetchCommittees]);

  const districtOptions = useMemo(
    () =>
      items.map((item) => ({
        value: item.districtId,
        label: item.districtName,
      })),
    [items]
  );

  const filteredItems = useMemo(() => {
    let result = items;

    if (selectedDistrictId !== 'all') {
      result = result.filter((i) => i.districtId === selectedDistrictId);
    }

    const q = searchInput.trim().toLowerCase();
    if (q) {
      result = result.filter((i) => {
        const c = i.committee;
        return (
          i.districtName.toLowerCase().includes(q) ||
          (c?.secretaryName && c.secretaryName.toLowerCase().includes(q)) ||
          (c?.secretaryPhone && c.secretaryPhone.toLowerCase().includes(q)) ||
          (c?.presidentName && c.presidentName.toLowerCase().includes(q)) ||
          (c?.presidentPhone && c.presidentPhone.toLowerCase().includes(q)) ||
          (c?.cashierName && c.cashierName.toLowerCase().includes(q)) ||
          (c?.cashierPhone && c.cashierPhone.toLowerCase().includes(q))
        );
      });
    }

    return result;
  }, [items, selectedDistrictId, searchInput]);

  const configuredCount = useMemo(
    () => items.filter((i) => Boolean(i.committee)).length,
    [items]
  );

  const handleReset = () => {
    setSelectedDistrictId('all');
    setSelectedYear(currentYear);
    setSearchInput('');
  };

  const renderPersonCell = (name?: string | null, phone?: string | null) => {
    if (!name && !phone) {
      return <span className="text-[#999999]">-</span>;
    }
    return (
      <div className="space-y-0.5">
        <p className="font-semibold text-[#171717] leading-snug">{name || '-'}</p>
        {phone && (
          <a
            href={toTelHref(phone)}
            className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#C92812] hover:underline"
          >
            <Phone className="w-3 h-3" />
            <span>{phone}</span>
          </a>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Compact Header & Stats */}
      <div className="bg-white p-5 rounded-xl border border-[#E3E3E3] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#171717]">
            District Committee Directory
          </h2>
          <p className="text-xs text-[#777777] mt-0.5">
            Centralized district conference dates and committee contacts (Secretary, President, Cashier) for {selectedYear}.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#E8F5EF] text-[#16845B]">
            <Users className="w-3.5 h-3.5" />
            <span>
              {configuredCount} / {items.length} Added
            </span>
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#E3E3E3] shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4">
            <label className="block text-[11px] font-bold text-[#555555] uppercase mb-1">
              District
            </label>
            <SearchableSelect
              options={districtOptions}
              value={selectedDistrictId}
              onChange={setSelectedDistrictId}
              includeAllOption
              allLabel="All Districts"
              placeholder="All Districts"
              searchPlaceholder="Search district..."
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-[#555555] uppercase mb-1">
              Membership Year
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E3E3E3] rounded-md h-[38px]"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label className="block text-[11px] font-bold text-[#555555] uppercase mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search district, name, or phone..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E3E3E3] rounded-md h-[38px]"
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <button
              type="button"
              onClick={handleReset}
              className="w-full btn-secondary text-xs py-2 h-[38px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* District Committees Table */}
      <div className="bg-white rounded-xl border border-[#E3E3E3] shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-[#E3E3E3] bg-[#F5F5F5] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-[#171717]">District Committees</h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FBE9E6] text-[#C92812] border border-[#C92812]/20">
              {filteredItems.length} {filteredItems.length === 1 ? 'District' : 'Districts'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#555555]">
            <Calendar className="w-3.5 h-3.5 text-[#C92812]" />
            <span>Year {selectedYear}</span>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[980px]">
            <thead className="bg-[#F5F5F5] border-b border-[#E3E3E3]">
              <tr>
                <th className="px-3 py-3 text-left font-bold text-[#171717] w-14">Sl. No.</th>
                <th className="px-3 py-3 text-left font-bold text-[#171717]">District Name</th>
                <th className="px-3 py-3 text-left font-bold text-[#171717] whitespace-nowrap">
                  Conference Date
                </th>
                <th className="px-3 py-3 text-left font-bold text-[#171717]">
                  District Secretary
                </th>
                <th className="px-3 py-3 text-left font-bold text-[#171717]">
                  District President
                </th>
                <th className="px-3 py-3 text-left font-bold text-[#171717]">
                  District Cashier
                </th>
                <th className="px-3 py-3 text-center font-bold text-[#171717] whitespace-nowrap">
                  Status
                </th>
                <th className="sticky right-0 bg-[#F5F5F5] px-3 py-3 text-center font-bold text-[#171717] border-l border-[#E3E3E3] whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E3E3]">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="w-7 h-7 text-[#C92812] animate-spin" />
                      <span className="text-xs font-medium text-[#777777]">
                        Loading district committees...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <p className="text-xs font-semibold text-[#C62828] mb-2">{loadError}</p>
                    <button
                      type="button"
                      onClick={fetchCommittees}
                      className="btn-primary text-xs"
                    >
                      Try Again
                    </button>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-[#777777]">
                    <p className="text-sm font-semibold text-[#171717]">
                      No matching districts found
                    </p>
                    <p className="text-xs mt-1">Try adjusting your search or filter.</p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const c = item.committee;
                  return (
                    <tr
                      key={item.districtId}
                      className="hover:bg-[#FAF9F7] transition-colors group"
                    >
                      <td className="px-3 py-3 text-[#555555] font-mono">{idx + 1}</td>
                      <td className="px-3 py-3 font-bold text-[#171717] whitespace-nowrap">
                        {item.districtName}
                      </td>
                      <td className="px-3 py-3 font-mono text-[#555555] whitespace-nowrap">
                        {formatDateDDMMYYYY(c?.districtConferenceDate)}
                      </td>
                      <td className="px-3 py-3">
                        {renderPersonCell(c?.secretaryName, c?.secretaryPhone)}
                      </td>
                      <td className="px-3 py-3">
                        {renderPersonCell(c?.presidentName, c?.presidentPhone)}
                      </td>
                      <td className="px-3 py-3">
                        {renderPersonCell(c?.cashierName, c?.cashierPhone)}
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        {c ? (
                          <span className="status-badge-active">Added</span>
                        ) : (
                          <span className="status-badge-pending">Pending</span>
                        )}
                      </td>
                      <td className="sticky right-0 bg-white group-hover:bg-[#FAF9F7] px-3 py-2 text-center border-l border-[#E3E3E3] whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({
                                open: true,
                                districtId: item.districtId,
                                districtName: item.districtName,
                                editMode: false,
                              })
                            }
                            className="p-1.5 rounded-md text-[#555555] hover:bg-[#F5F5F5] hover:text-[#171717] transition-colors"
                            title={`View ${item.districtName} Committee`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({
                                open: true,
                                districtId: item.districtId,
                                districtName: item.districtName,
                                editMode: true,
                              })
                            }
                            className="p-1.5 rounded-md text-[#C92812] hover:bg-[#FBE9E6] transition-colors"
                            title={
                              c
                                ? `Edit ${item.districtName} Committee`
                                : `Add ${item.districtName} Committee`
                            }
                          >
                            {c ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View / Add / Edit District Committee Modal */}
      <DistrictCommitteeModal
        isOpen={modalState.open}
        onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
        districtId={modalState.districtId}
        districtName={modalState.districtName}
        membershipYear={selectedYear}
        initialEditMode={modalState.editMode}
        onSaved={fetchCommittees}
      />
    </div>
  );
};
