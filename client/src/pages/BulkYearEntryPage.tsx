import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  dashboardService,
  districtService,
  municipalityService,
  recordService,
} from '../services/api';
import { BulkRecordItemPayload, District, MunicipalityListItem } from '../types';
import { useToast } from '../context/ToastContext';
import { SearchableSelect } from '../components/common/SearchableSelect';
import { YearSelect } from '../components/common/YearSelect';
import { formatINR, getCurrentYear, getDefaultYears } from '../utils/formatters';
import {
  Loader2,
  Save,
  RotateCcw,
  Search,
  CalendarDays,
  CheckCircle2,
} from 'lucide-react';

interface RowDraft {
  municipalityId: string;
  totalMembers: string;
  totalAmount: string;
  unitConferenceDate: string;
  receiptNo: string;
  receiptDate: string;
  remark: string;
  dirty: boolean;
}

const makeDraft = (row: MunicipalityListItem): RowDraft => ({
  municipalityId: row.id,
  totalMembers: row.hasMembershipRecord ? String(row.totalMembers) : '',
  totalAmount: row.hasMembershipRecord ? String(row.totalAmount) : '',
  unitConferenceDate: row.unitConferenceDate || '',
  receiptNo: row.receiptNo || '',
  receiptDate: row.receiptDate || '',
  remark: row.remark || '',
  dirty: false,
});

export const BulkYearEntryPage: React.FC = () => {
  const { success, error } = useToast();
  const currentYear = getCurrentYear();

  const [districts, setDistricts] = useState<District[]>([]);
  const [availableYears, setAvailableYears] = useState<number[]>(() => getDefaultYears(currentYear));

  const [selectedYear, setSelectedYear] = useState<number>(currentYear - 1);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchInput, setSearchInput] = useState<string>('');

  const [rows, setRows] = useState<MunicipalityListItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [distRes, statsRes] = await Promise.all([
          districtService.getAll(),
          dashboardService.getStats({ year: currentYear }),
        ]);
        setDistricts(distRes.data || []);
        if (statsRes.data.availableYears?.length) {
          const merged = new Set([...getDefaultYears(currentYear), ...statsRes.data.availableYears]);
          setAvailableYears(Array.from(merged).sort((a, b) => b - a));
        }
      } catch (err: any) {
        error(err.response?.data?.message || 'Failed to load districts.');
      }
    };
    loadMeta();
  }, [currentYear, error]);

  const fetchRows = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await municipalityService.list({
        districtId: selectedDistrictId === 'all' ? undefined : selectedDistrictId,
        year: selectedYear,
        type: selectedType === 'all' ? undefined : selectedType,
        page: 1,
        limit: 500,
        sortBy: 'municipalityName',
        sortOrder: 'asc',
      });
      const fetched = res.data || [];
      setRows(fetched);

      const nextDrafts: Record<string, RowDraft> = {};
      for (const r of fetched) {
        nextDrafts[r.id] = makeDraft(r);
      }
      setDrafts(nextDrafts);
    } catch (err: any) {
      error(err.response?.data?.message || 'Failed to load municipalities.');
      setRows([]);
      setDrafts({});
    } finally {
      setIsLoading(false);
    }
  }, [selectedDistrictId, selectedYear, selectedType, error]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  const updateDraft = (
    municipalityId: string,
    field: keyof Omit<RowDraft, 'municipalityId' | 'dirty'>,
    value: string
  ) => {
    setDrafts((prev) => {
      const existing = prev[municipalityId];
      if (!existing) return prev;
      return {
        ...prev,
        [municipalityId]: {
          ...existing,
          [field]: value,
          dirty: true,
        },
      };
    });
  };

  const visibleRows = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.municipalityName.toLowerCase().includes(q) ||
        r.districtName.toLowerCase().includes(q)
    );
  }, [rows, searchInput]);

  const dirtyDrafts = useMemo(
    () => Object.values(drafts).filter((d) => d.dirty),
    [drafts]
  );

  const liveTotals = useMemo(() => {
    let members = 0;
    let amount = 0;
    for (const r of visibleRows) {
      const d = drafts[r.id];
      if (!d) continue;
      const m = Number(d.totalMembers);
      const a = Number(d.totalAmount);
      if (Number.isFinite(m) && m > 0) members += Math.floor(m);
      if (Number.isFinite(a) && a > 0) amount += a;
    }
    return { totalMembers: members, totalAmount: Math.round(amount * 100) / 100 };
  }, [visibleRows, drafts]);

  const handleSaveAll = async () => {
    if (dirtyDrafts.length === 0) return;

    const payload: BulkRecordItemPayload[] = [];
    for (const d of dirtyDrafts) {
      const m = d.totalMembers === '' ? 0 : Number(d.totalMembers);
      const a = d.totalAmount === '' ? 0 : Number(d.totalAmount);
      if (!Number.isInteger(m) || m < 0) {
        error('Total Members must be a non-negative whole number in all modified rows.');
        return;
      }
      if (!Number.isFinite(a) || a < 0) {
        error('Total Amount must be a non-negative number in all modified rows.');
        return;
      }
      payload.push({
        municipalityId: d.municipalityId,
        totalMembers: m,
        totalAmount: a,
        unitConferenceDate: d.unitConferenceDate || null,
        receiptNo: d.receiptNo.trim() || null,
        receiptDate: d.receiptDate || null,
        remark: d.remark.trim() || null,
      });
    }

    try {
      setIsSaving(true);
      const res = await recordService.bulkUpsert(selectedYear, payload);
      success(res.message || `Saved ${payload.length} record(s) for ${selectedYear}.`);
      fetchRows();
    } catch (err: any) {
      error(err.response?.data?.message || 'Failed to save bulk membership records.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscardChanges = () => {
    const reset: Record<string, RowDraft> = {};
    for (const r of rows) {
      reset[r.id] = makeDraft(r);
    }
    setDrafts(reset);
  };

  const districtOptions = districts.map((d) => ({
    value: d.id,
    label: d.districtName,
  }));

  const isSpecificDistrict = selectedDistrictId !== 'all';

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-xl border border-[#E3E3E3] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C92812] uppercase tracking-wide">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Year-wise Bulk Entry</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[#171717] mt-0.5">
            Enter Previous / Separate Year Membership Details
          </h2>
          <p className="text-xs text-[#777777] mt-0.5">
            Select any membership year (including older years) and edit multiple municipalities or corporations together. Only modified rows are saved.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {dirtyDrafts.length > 0 && (
            <button
              type="button"
              onClick={handleDiscardChanges}
              disabled={isSaving}
              className="btn-secondary text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Discard ({dirtyDrafts.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving || dirtyDrafts.length === 0}
            className="btn-primary text-xs"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>
              {isSaving
                ? 'Saving...'
                : dirtyDrafts.length > 0
                ? `Save All Changes (${dirtyDrafts.length})`
                : 'Save All Changes'}
            </span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-[#E3E3E3] shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-[#C92812] uppercase mb-1">
              Membership Year
            </label>
            <YearSelect
              value={selectedYear}
              onChange={(yr) => setSelectedYear(yr)}
              availableYears={availableYears}
            />
          </div>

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
              Municipality Type
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E3E3E3] rounded-md h-[38px]"
            >
              <option value="all">All Types</option>
              <option value="Municipality">Municipality</option>
              <option value="Municipal Corporation">Municipal Corporation</option>
            </select>
          </div>

          <div className="lg:col-span-4">
            <label className="block text-[11px] font-bold text-[#555555] uppercase mb-1">
              Quick Filter
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Filter municipality or district..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E3E3E3] rounded-md h-[38px]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Editable Grid */}
      <div className="bg-white rounded-xl border border-[#E3E3E3] shadow-2xs overflow-hidden">
        <div className="p-3.5 border-b border-[#E3E3E3] bg-[#F5F5F5] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#171717]">
              Editing Year {selectedYear}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#FBE9E6] text-[#C92812] font-semibold">
              {visibleRows.length} local bodies
            </span>
            {dirtyDrafts.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#FFF4D6] text-[#C77A00] font-semibold">
                {dirtyDrafts.length} unsaved change(s)
              </span>
            )}
          </div>
          <span className="text-[#555555] inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#16845B]" />
            <span>Pre-filled rows already have saved records for {selectedYear}</span>
          </span>
        </div>

        <div className="overflow-x-auto max-h-[65vh]">
          <table className="w-full text-xs border-collapse min-w-[1120px]">
            <thead className="sticky top-0 z-20 bg-[#F5F5F5] border-b border-[#E3E3E3]">
              <tr>
                <th className="px-2.5 py-2.5 text-left font-bold text-[#171717] w-10">#</th>
                {!isSpecificDistrict && (
                  <th className="px-2.5 py-2.5 text-left font-bold text-[#171717] whitespace-nowrap">
                    District
                  </th>
                )}
                <th className="px-2.5 py-2.5 text-left font-bold text-[#171717] whitespace-nowrap min-w-[170px]">
                  Municipality / Corp.
                </th>
                <th className="px-2.5 py-2.5 text-left font-bold text-[#171717] whitespace-nowrap w-28">
                  Members
                </th>
                <th className="px-2.5 py-2.5 text-left font-bold text-[#171717] whitespace-nowrap w-32">
                  Amount (₹)
                </th>
                <th className="px-2.5 py-2.5 text-left font-bold text-[#171717] whitespace-nowrap w-36">
                  Unit Conf. Date
                </th>
                <th className="px-2.5 py-2.5 text-left font-bold text-[#171717] whitespace-nowrap w-32">
                  Receipt No.
                </th>
                <th className="px-2.5 py-2.5 text-left font-bold text-[#171717] whitespace-nowrap w-36">
                  Receipt Date
                </th>
                <th className="px-2.5 py-2.5 text-left font-bold text-[#171717] min-w-[180px]">
                  Remark
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E3E3]">
              {isLoading ? (
                <tr>
                  <td colSpan={isSpecificDistrict ? 8 : 9} className="py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="w-7 h-7 text-[#C92812] animate-spin" />
                      <span className="text-xs text-[#777777]">
                        Loading municipalities for {selectedYear}...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={isSpecificDistrict ? 8 : 9}
                    className="py-12 text-center text-[#777777]"
                  >
                    No municipalities match your current filters.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row, idx) => {
                  const d = drafts[row.id];
                  if (!d) return null;
                  return (
                    <tr
                      key={row.id}
                      className={
                        d.dirty
                          ? 'bg-[#FFF4D6]/50'
                          : row.hasMembershipRecord
                          ? 'bg-[#E8F5EF]/25 hover:bg-[#FAF9F7]'
                          : 'hover:bg-[#FAF9F7]'
                      }
                    >
                      <td className="px-2.5 py-2 font-mono text-[#777777]">{idx + 1}</td>
                      {!isSpecificDistrict && (
                        <td className="px-2.5 py-2 text-[#555555] whitespace-nowrap">
                          {row.districtName}
                        </td>
                      )}
                      <td className="px-2.5 py-2">
                        <div className="font-semibold text-[#171717] leading-tight">
                          {row.municipalityName}
                        </div>
                        <div className="text-[10px] text-[#777777]">{row.municipalityType}</div>
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={d.totalMembers}
                          onChange={(e) => updateDraft(row.id, 'totalMembers', e.target.value)}
                          placeholder="0"
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#E3E3E3] rounded"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={d.totalAmount}
                          onChange={(e) => updateDraft(row.id, 'totalAmount', e.target.value)}
                          placeholder="0.00"
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#E3E3E3] rounded"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="date"
                          value={d.unitConferenceDate}
                          onChange={(e) =>
                            updateDraft(row.id, 'unitConferenceDate', e.target.value)
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#E3E3E3] rounded"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={d.receiptNo}
                          onChange={(e) => updateDraft(row.id, 'receiptNo', e.target.value)}
                          placeholder="Receipt no."
                          className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-[#E3E3E3] rounded"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="date"
                          value={d.receiptDate}
                          onChange={(e) => updateDraft(row.id, 'receiptDate', e.target.value)}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#E3E3E3] rounded"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={d.remark}
                          onChange={(e) => updateDraft(row.id, 'remark', e.target.value)}
                          placeholder="Optional remark"
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#E3E3E3] rounded"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {!isLoading && visibleRows.length > 0 && (
              <tfoot className="bg-[#FBE9E6] border-t-2 border-[#C92812] font-bold text-[#171717]">
                <tr>
                  <td
                    colSpan={isSpecificDistrict ? 2 : 3}
                    className="px-3 py-2.5 text-right uppercase text-[11px]"
                  >
                    Live Total ({visibleRows.length} shown)
                  </td>
                  <td className="px-3 py-2.5 font-mono">
                    {liveTotals.totalMembers.toLocaleString('en-IN')}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[#16845B]">
                    {formatINR(liveTotals.totalAmount)}
                  </td>
                  <td colSpan={4} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
