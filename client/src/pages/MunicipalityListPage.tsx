import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  dashboardService,
  districtService,
  exportService,
  municipalityService,
} from '../services/api';
import {
  District,
  MunicipalityListItem,
  MunicipalityTotals,
  PaginationMeta,
} from '../types';
import { useToast } from '../context/ToastContext';
import { SearchableSelect } from '../components/common/SearchableSelect';
import { YearSelect } from '../components/common/YearSelect';
import { OfficialLetterhead } from '../components/common/OfficialLetterhead';
import { DistrictCommitteeModal } from '../components/abmwf/DistrictCommitteeModal';
import { MunicipalityFormModal } from '../components/abmwf/MunicipalityFormModal';
import { MunicipalityViewModal } from '../components/abmwf/MunicipalityViewModal';
import { DeleteMunicipalityModal } from '../components/abmwf/DeleteMunicipalityModal';
import { MembershipRecordModal } from '../components/abmwf/MembershipRecordModal';
import {
  formatDateDDMMYYYY,
  formatINR,
  getCurrentYear,
  getDefaultYears,
} from '../utils/formatters';
import {
  Users,
  RotateCcw,
  Search,
  Plus,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Eye,
  Pencil,
  Trash2,
  Loader2,
  PhoneCall,
  CalendarPlus,
} from 'lucide-react';

type SortKey =
  | 'districtName'
  | 'municipalityName'
  | 'municipalityType'
  | 'totalMembers'
  | 'totalAmount'
  | 'unitConferenceDate'
  | 'districtConferenceDate'
  | 'receiptNo'
  | 'receiptDate';

export const MunicipalityListPage: React.FC = () => {
  const { success, error } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentYear = getCurrentYear();

  // Reference data
  const [districts, setDistricts] = useState<District[]>([]);
  const [availableYears, setAvailableYears] = useState<number[]>(() => getDefaultYears(currentYear));

  // Filters (initialized from URL query params when navigated from Dashboard)
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(
    searchParams.get('districtId') || 'all'
  );
  const [selectedYear, setSelectedYear] = useState<number>(() => {
    const paramYr = Number(searchParams.get('year'));
    return Number.isInteger(paramYr) && paramYr >= 1950 && paramYr <= 2100
      ? paramYr
      : currentYear;
  });
  const [selectedType, setSelectedType] = useState<string>(
    searchParams.get('type') || 'all'
  );
  const [searchInput, setSearchInput] = useState<string>(
    searchParams.get('search') || ''
  );
  const [debouncedSearch, setDebouncedSearch] = useState<string>(
    searchParams.get('search') || ''
  );

  // Table sorting & pagination
  const [sortBy, setSortBy] = useState<SortKey>('municipalityName');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(25);

  // Data state
  const [rows, setRows] = useState<MunicipalityListItem[]>([]);
  const [totals, setTotals] = useState<MunicipalityTotals>({ totalMembers: 0, totalAmount: 0 });
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [tableLoading, setTableLoading] = useState<boolean>(true);
  const [tableError, setTableError] = useState<string | null>(null);

  // Export dropdown state
  const [exportOpen, setExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  // Modal states
  const [districtCommitteeModal, setDistrictCommitteeModal] = useState<{
    open: boolean;
    districtId: string;
    districtName: string;
    year: number;
    editMode: boolean;
  }>({ open: false, districtId: '', districtName: '', year: currentYear, editMode: false });

  const [formModal, setFormModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    municipalityId: string | null;
  }>({ open: false, mode: 'create', municipalityId: null });

  const [viewModal, setViewModal] = useState<{
    open: boolean;
    municipalityId: string | null;
  }>({ open: false, municipalityId: null });

  const [deleteTarget, setDeleteTarget] = useState<MunicipalityListItem | null>(null);

  const [yearModal, setYearModal] = useState<{
    open: boolean;
    municipalityId: string | null;
    municipalityName: string;
    municipalityType: 'Municipality' | 'Municipal Corporation';
    districtId: string;
    districtName: string;
    initialYear: number;
  }>({
    open: false,
    municipalityId: null,
    municipalityName: '',
    municipalityType: 'Municipality',
    districtId: '',
    districtName: '',
    initialYear: currentYear - 1,
  });

  // Close export dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Keep URL query params synced with active filters
  useEffect(() => {
    const params: Record<string, string> = {};
    if (selectedDistrictId !== 'all') params.districtId = selectedDistrictId;
    if (selectedYear !== currentYear) params.year = String(selectedYear);
    if (selectedType !== 'all') params.type = selectedType;
    if (debouncedSearch) params.search = debouncedSearch;
    setSearchParams(params, { replace: true });
  }, [selectedDistrictId, selectedYear, selectedType, debouncedSearch, currentYear, setSearchParams]);

  // Load districts and available years on mount
  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [distRes, statsRes] = await Promise.all([
          districtService.getAll(),
          dashboardService.getStats({ year: selectedYear }),
        ]);
        setDistricts(distRes.data || []);
        if (statsRes.data.availableYears?.length) {
          setAvailableYears(statsRes.data.availableYears);
        }
      } catch (err: any) {
        error(err.response?.data?.message || 'Failed to load districts.');
      }
    };
    loadMeta();
  }, []);

  const fetchMunicipalities = useCallback(async () => {
    try {
      setTableLoading(true);
      setTableError(null);
      const res = await municipalityService.list({
        districtId: selectedDistrictId === 'all' ? undefined : selectedDistrictId,
        year: selectedYear,
        type: selectedType === 'all' ? undefined : selectedType,
        search: debouncedSearch || undefined,
        page,
        limit,
        sortBy,
        sortOrder,
      });
      setRows(res.data || []);
      setTotals(res.totals || { totalMembers: 0, totalAmount: 0 });
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err: any) {
      setTableError(err.response?.data?.message || 'Failed to load municipality records.');
      setRows([]);
    } finally {
      setTableLoading(false);
    }
  }, [selectedDistrictId, selectedYear, selectedType, debouncedSearch, page, limit, sortBy, sortOrder]);

  useEffect(() => {
    fetchMunicipalities();
  }, [fetchMunicipalities]);

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleResetFilters = () => {
    setSelectedDistrictId('all');
    setSelectedYear(currentYear);
    setSelectedType('all');
    setSearchInput('');
    setDebouncedSearch('');
    setSortBy('municipalityName');
    setSortOrder('asc');
    setPage(1);
  };

  const isSpecificDistrict = selectedDistrictId !== 'all';
  const selectedDistrictObj = districts.find((d) => d.id === selectedDistrictId);

  const openDistrictCommittee = (
    districtId = selectedDistrictId,
    year = selectedYear,
    editMode = false
  ) => {
    const dist = districts.find((d) => d.id === districtId);
    if (!dist) return;
    setDistrictCommitteeModal({
      open: true,
      districtId: dist.id,
      districtName: dist.districtName,
      year,
      editMode,
    });
  };

  const handleDeleteConfirm = async (options: { year?: number; permanent?: boolean }) => {
    if (!deleteTarget) return;
    try {
      const res = await municipalityService.delete(deleteTarget.id, options);
      success(res.message || 'Record deleted successfully.');
      setDeleteTarget(null);
      fetchMunicipalities();
    } catch (err: any) {
      error(err.response?.data?.message || 'Failed to delete record.');
    }
  };

  const handleExport = async (
    format: 'excel' | 'pdf',
    report: 'summary' | 'committee'
  ) => {
    setExportOpen(false);
    try {
      setIsExporting(true);
      const params = {
        districtId: selectedDistrictId === 'all' ? undefined : selectedDistrictId,
        year: selectedYear,
        type: selectedType === 'all' ? undefined : selectedType,
        search: debouncedSearch || undefined,
        sortBy,
        sortOrder,
        report,
      };
      if (format === 'excel') {
        await exportService.downloadExcel(params);
      } else {
        await exportService.downloadPdf(params);
      }
      success(
        `${report === 'committee' ? 'Committee contact report' : 'Municipality report'} exported as ${format.toUpperCase()}.`
      );
    } catch (err: any) {
      error(err.response?.data?.message || 'Export failed. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    setExportOpen(false);
    window.print();
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortBy !== key) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-[#999999]" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#C92812]" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#C92812]" />
    );
  };

  const districtOptions = districts.map((d) => ({
    value: d.id,
    label: d.districtName,
  }));

  const startIndex = (pagination.page - 1) * pagination.limit;

  return (
    <div id="print-container" className="space-y-5">
      {/* Print-Only Official ABMWF Letterhead */}
      <div className="hidden print:block">
        <OfficialLetterhead
          subtitle={`District: ${selectedDistrictObj?.districtName || 'All Districts'}  |  Membership Year: ${selectedYear}  |  Generated: ${formatDateDDMMYYYY(new Date().toISOString())}`}
        />
      </div>

      {/* Compact Filter Section */}
      <div className="filter-bar bg-white p-4 rounded-xl border border-[#E3E3E3] shadow-2xs no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          {/* Searchable District Dropdown */}
          <div className="lg:col-span-4">
            <label className="block text-[11px] font-bold text-[#555555] uppercase mb-1">
              District
            </label>
            <SearchableSelect
              options={districtOptions}
              value={selectedDistrictId}
              onChange={(val) => {
                setSelectedDistrictId(val);
                setPage(1);
              }}
              includeAllOption
              allLabel="All Districts"
              placeholder="All Districts"
              searchPlaceholder="Search district..."
            />
          </div>

          {/* View District Committee Button */}
          <div className="lg:col-span-3">
            <button
              type="button"
              disabled={!isSpecificDistrict}
              onClick={() => openDistrictCommittee(selectedDistrictId, selectedYear, false)}
              className="w-full btn-secondary text-xs py-2 h-[38px]"
              title={
                isSpecificDistrict
                  ? `View committee details for ${selectedDistrictObj?.districtName}`
                  : 'Select a specific district first'
              }
            >
              <Users className="w-4 h-4 text-[#C92812]" />
              <span>View District Committee</span>
            </button>
          </div>

          {/* Membership Year Dropdown */}
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-[#555555] uppercase mb-1">
              Membership Year
            </label>
            <YearSelect
              value={selectedYear}
              onChange={(yr) => {
                setSelectedYear(yr);
                setPage(1);
              }}
              availableYears={availableYears}
            />
          </div>

          {/* Municipality Type Dropdown */}
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-[#555555] uppercase mb-1">
              Municipality Type
            </label>
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E3E3E3] rounded-md h-[38px]"
            >
              <option value="all">All Types</option>
              <option value="Municipality">Municipality</option>
              <option value="Municipal Corporation">Municipal Corporation</option>
            </select>
          </div>

          {/* Reset Filters Button */}
          <div className="lg:col-span-1">
            <button
              type="button"
              onClick={handleResetFilters}
              className="w-full btn-secondary text-xs py-2 h-[38px] px-3"
              title="Reset Filters"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="lg:hidden">Reset Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* Municipality Management Table Card */}
      <div className="bg-white rounded-xl border border-[#E3E3E3] shadow-2xs overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-4 border-b border-[#E3E3E3] flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#F5F5F5] no-print">
          {/* Left: Title & Count */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-sm sm:text-base font-bold text-[#171717]">
              Municipality List
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FBE9E6] text-[#C92812] border border-[#C92812]/20">
              {pagination.total} {pagination.total === 1 ? 'Record' : 'Records'}
            </span>
          </div>

          {/* Right: Search, Export Dropdown, + Add Municipality */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-none sm:w-64">
              <Search className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search municipality or receipt no..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-[#E3E3E3] rounded-md h-[36px]"
              />
            </div>

            {/* Export Dropdown */}
            <div ref={exportRef} className="relative">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => setExportOpen((prev) => !prev)}
                className="btn-secondary text-xs h-[36px] px-3"
              >
                {isExporting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-[#C92812]" />
                )}
                <span>Export</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#777777]" />
              </button>

              {exportOpen && (
                <div className="absolute right-0 mt-1.5 w-60 bg-white border border-[#E3E3E3] rounded-lg shadow-lg z-30 py-1.5">
                  <p className="px-3 py-1 text-[10px] font-bold uppercase text-[#777777]">
                    Municipality Report
                  </p>
                  <button
                    type="button"
                    onClick={() => handleExport('excel', 'summary')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#171717] hover:bg-[#FAF9F7] text-left"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#16845B]" />
                    <span>Export to Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('pdf', 'summary')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#171717] hover:bg-[#FAF9F7] text-left"
                  >
                    <FileText className="w-4 h-4 text-[#C92812]" />
                    <span>Export to PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#171717] hover:bg-[#FAF9F7] text-left"
                  >
                    <Printer className="w-4 h-4 text-[#555555]" />
                    <span>Print</span>
                  </button>

                  <div className="my-1 border-t border-[#E3E3E3]" />
                  <p className="px-3 py-1 text-[10px] font-bold uppercase text-[#777777]">
                    Committee Contacts
                  </p>
                  <button
                    type="button"
                    onClick={() => handleExport('excel', 'committee')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#171717] hover:bg-[#FAF9F7] text-left"
                  >
                    <PhoneCall className="w-4 h-4 text-[#16845B]" />
                    <span>Contacts Report (Excel)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('pdf', 'committee')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#171717] hover:bg-[#FAF9F7] text-left"
                  >
                    <PhoneCall className="w-4 h-4 text-[#C92812]" />
                    <span>Contacts Report (PDF)</span>
                  </button>
                </div>
              )}
            </div>

            {/* + Add Municipality Button */}
            <button
              type="button"
              onClick={() =>
                setFormModal({ open: true, mode: 'create', municipalityId: null })
              }
              className="btn-primary text-xs h-[36px] px-3.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Municipality</span>
            </button>
          </div>
        </div>

        {/* Horizontally Scrollable Table */}
        <div className="overflow-x-auto max-h-[68vh]">
          <table className="w-full text-xs border-collapse min-w-[1100px]">
            <thead className="sticky top-0 z-20 bg-[#F5F5F5] border-b border-[#E3E3E3]">
              <tr>
                <th className="px-3 py-3 text-left font-bold text-[#171717] whitespace-nowrap w-14">
                  Sl. No.
                </th>
                {!isSpecificDistrict && (
                  <th className="px-3 py-3 text-left font-bold text-[#171717] whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('districtName')}
                      className="inline-flex items-center gap-1 hover:text-[#C92812]"
                    >
                      <span>District Name</span>
                      {renderSortIcon('districtName')}
                    </button>
                  </th>
                )}
                <th className="px-3 py-3 text-left font-bold text-[#171717] whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('municipalityName')}
                    className="inline-flex items-center gap-1 hover:text-[#C92812]"
                  >
                    <span>Municipality Name</span>
                    {renderSortIcon('municipalityName')}
                  </button>
                </th>
                <th className="px-3 py-3 text-left font-bold text-[#171717] whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('municipalityType')}
                    className="inline-flex items-center gap-1 hover:text-[#C92812]"
                  >
                    <span>Municipality Type</span>
                    {renderSortIcon('municipalityType')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-bold text-[#171717] whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('totalMembers')}
                    className="inline-flex items-center gap-1 hover:text-[#C92812]"
                  >
                    <span>Total Members</span>
                    {renderSortIcon('totalMembers')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-bold text-[#171717] whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('totalAmount')}
                    className="inline-flex items-center gap-1 hover:text-[#C92812]"
                  >
                    <span>Total Amount</span>
                    {renderSortIcon('totalAmount')}
                  </button>
                </th>
                <th className="px-3 py-3 text-left font-bold text-[#171717] whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('unitConferenceDate')}
                    className="inline-flex items-center gap-1 hover:text-[#C92812]"
                  >
                    <span>Unit Conf. Date</span>
                    {renderSortIcon('unitConferenceDate')}
                  </button>
                </th>
                <th className="px-3 py-3 text-left font-bold text-[#171717] whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('districtConferenceDate')}
                    className="inline-flex items-center gap-1 hover:text-[#C92812]"
                  >
                    <span>District Conf. Date</span>
                    {renderSortIcon('districtConferenceDate')}
                  </button>
                </th>
                <th className="px-3 py-3 text-left font-bold text-[#171717] whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('receiptNo')}
                    className="inline-flex items-center gap-1 hover:text-[#C92812]"
                  >
                    <span>Receipt No.</span>
                    {renderSortIcon('receiptNo')}
                  </button>
                </th>
                <th className="px-3 py-3 text-left font-bold text-[#171717] whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('receiptDate')}
                    className="inline-flex items-center gap-1 hover:text-[#C92812]"
                  >
                    <span>Receipt Date</span>
                    {renderSortIcon('receiptDate')}
                  </button>
                </th>
                <th className="px-3 py-3 text-left font-bold text-[#171717] min-w-[160px]">
                  Remark
                </th>
                <th className="action-buttons sticky right-0 z-30 bg-[#F5F5F5] px-3 py-3 text-center font-bold text-[#171717] whitespace-nowrap border-l border-[#E3E3E3] no-print">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E3E3E3]">
              {tableLoading ? (
                <tr>
                  <td colSpan={isSpecificDistrict ? 11 : 12} className="py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="w-7 h-7 text-[#C92812] animate-spin" />
                      <span className="text-xs font-medium text-[#777777]">
                        Loading municipality records...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : tableError ? (
                <tr>
                  <td colSpan={isSpecificDistrict ? 11 : 12} className="py-12 text-center">
                    <p className="text-xs font-semibold text-[#C62828] mb-2">{tableError}</p>
                    <button
                      type="button"
                      onClick={fetchMunicipalities}
                      className="btn-primary text-xs"
                    >
                      Try Again
                    </button>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={isSpecificDistrict ? 11 : 12}
                    className="py-14 text-center text-[#777777]"
                  >
                    <p className="text-sm font-semibold text-[#171717]">
                      No municipalities found
                    </p>
                    <p className="text-xs mt-1">
                      Try adjusting your filters or click "+ Add Municipality" to add a new record.
                    </p>
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[#FAF9F7] transition-colors group"
                  >
                    <td className="px-3 py-2.5 text-[#555555] font-mono">
                      {startIndex + idx + 1}
                    </td>
                    {!isSpecificDistrict && (
                      <td className="px-3 py-2.5 text-[#555555] whitespace-nowrap">
                        {row.districtName}
                      </td>
                    )}
                    <td className="px-3 py-2.5 font-semibold text-[#171717] whitespace-nowrap">
                      {row.municipalityName}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          row.municipalityType === 'Municipal Corporation'
                            ? 'bg-[#FFF4D6] text-[#C77A00]'
                            : 'bg-[#F5F5F5] text-[#555555]'
                        }`}
                      >
                        {row.municipalityType}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-[#171717] whitespace-nowrap">
                      {row.hasMembershipRecord
                        ? row.totalMembers.toLocaleString('en-IN')
                        : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-[#16845B] whitespace-nowrap">
                      {row.hasMembershipRecord ? formatINR(row.totalAmount) : '-'}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[#555555] whitespace-nowrap">
                      {formatDateDDMMYYYY(row.unitConferenceDate)}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[#555555] whitespace-nowrap">
                      {formatDateDDMMYYYY(row.districtConferenceDate)}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[#171717] whitespace-nowrap">
                      {row.receiptNo || '-'}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[#555555] whitespace-nowrap">
                      {formatDateDDMMYYYY(row.receiptDate)}
                    </td>
                    <td
                      className="px-3 py-2.5 text-[#555555] max-w-[200px] truncate"
                      title={row.remark || ''}
                    >
                      {row.remark || '-'}
                    </td>
                    <td className="action-buttons sticky right-0 z-10 bg-white group-hover:bg-[#FAF9F7] px-3 py-2 text-center whitespace-nowrap border-l border-[#E3E3E3] no-print">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setViewModal({ open: true, municipalityId: row.id })
                          }
                          className="p-1.5 rounded-md text-[#555555] hover:bg-[#F5F5F5] hover:text-[#171717] transition-colors"
                          title="View Details"
                          aria-label={`View ${row.municipalityName}`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setYearModal({
                              open: true,
                              municipalityId: row.id,
                              municipalityName: row.municipalityName,
                              municipalityType: row.municipalityType,
                              districtId: row.districtId,
                              districtName: row.districtName,
                              initialYear: selectedYear - 1,
                            })
                          }
                          className="p-1.5 rounded-md text-[#16845B] hover:bg-[#E8F5EF] transition-colors"
                          title="Add / Edit Separate Year Membership"
                          aria-label={`Add year membership for ${row.municipalityName}`}
                        >
                          <CalendarPlus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormModal({
                              open: true,
                              mode: 'edit',
                              municipalityId: row.id,
                            })
                          }
                          className="p-1.5 rounded-md text-[#C92812] hover:bg-[#FBE9E6] transition-colors"
                          title="Edit Municipality"
                          aria-label={`Edit ${row.municipalityName}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          className="p-1.5 rounded-md text-[#C62828] hover:bg-[#FDECEC] transition-colors"
                          title={`Delete ${selectedYear} Record`}
                          aria-label={`Delete ${row.municipalityName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {/* Totals Row across ALL matching records (including other pages) */}
            {!tableLoading && !tableError && rows.length > 0 && (
              <tfoot className="bg-[#FBE9E6] border-t-2 border-[#C92812] font-bold text-[#171717]">
                <tr>
                  <td
                    colSpan={isSpecificDistrict ? 3 : 4}
                    className="px-3 py-3 text-right uppercase tracking-wide text-[11px]"
                  >
                    Total (All {pagination.total} Matching Records)
                  </td>
                  <td className="px-3 py-3 text-right font-mono whitespace-nowrap">
                    {totals.totalMembers.toLocaleString('en-IN')}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-[#16845B] whitespace-nowrap">
                    {formatINR(totals.totalAmount)}
                  </td>
                  <td colSpan={6} className="px-3 py-3" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="pagination-container px-4 py-3 border-t border-[#E3E3E3] bg-[#FAF9F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#555555] no-print">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 bg-white border border-[#E3E3E3] rounded-md text-xs"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <span className="ml-2">
              Showing{' '}
              <strong className="text-[#171717]">
                {pagination.total === 0 ? 0 : startIndex + 1}
              </strong>
              –
              <strong className="text-[#171717]">
                {Math.min(startIndex + rows.length, pagination.total)}
              </strong>{' '}
              of <strong className="text-[#171717]">{pagination.total}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn-secondary text-xs py-1.5 px-2.5"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <span className="px-3 font-semibold text-[#171717]">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              className="btn-secondary text-xs py-1.5 px-2.5"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* District Committee Modal */}
      <DistrictCommitteeModal
        isOpen={districtCommitteeModal.open}
        onClose={() =>
          setDistrictCommitteeModal((prev) => ({ ...prev, open: false }))
        }
        districtId={districtCommitteeModal.districtId}
        districtName={districtCommitteeModal.districtName}
        membershipYear={districtCommitteeModal.year}
        initialEditMode={districtCommitteeModal.editMode}
        onSaved={() => {
          fetchMunicipalities();
        }}
      />

      {/* Add / Edit Municipality Modal */}
      <MunicipalityFormModal
        isOpen={formModal.open}
        onClose={() => setFormModal((prev) => ({ ...prev, open: false }))}
        mode={formModal.mode}
        municipalityId={formModal.municipalityId}
        districts={districts}
        availableYears={availableYears}
        defaultDistrictId={selectedDistrictId}
        defaultYear={selectedYear}
        onSaved={fetchMunicipalities}
        onEditDistrictCommittee={(distId, yr) =>
          openDistrictCommittee(distId, yr, true)
        }
      />

      {/* View Municipality Modal */}
      <MunicipalityViewModal
        isOpen={viewModal.open}
        onClose={() => setViewModal({ open: false, municipalityId: null })}
        municipalityId={viewModal.municipalityId}
        membershipYear={selectedYear}
        onEdit={(id) => {
          setViewModal({ open: false, municipalityId: null });
          setFormModal({ open: true, mode: 'edit', municipalityId: id });
        }}
        onAddOrEditYear={(m) => {
          setViewModal({ open: false, municipalityId: null });
          setYearModal({
            open: true,
            municipalityId: m.id,
            municipalityName: m.municipalityName,
            municipalityType: m.municipalityType,
            districtId: m.districtId,
            districtName: m.districtName,
            initialYear: m.year,
          });
        }}
      />

      {/* Separate / Previous Year Membership Modal */}
      <MembershipRecordModal
        isOpen={yearModal.open}
        onClose={() => setYearModal((prev) => ({ ...prev, open: false }))}
        municipalityId={yearModal.municipalityId}
        municipalityName={yearModal.municipalityName}
        municipalityType={yearModal.municipalityType}
        districtId={yearModal.districtId}
        districtName={yearModal.districtName}
        initialYear={yearModal.initialYear}
        availableYears={availableYears}
        onSaved={fetchMunicipalities}
      />

      {/* Delete Confirmation Modal */}
      <DeleteMunicipalityModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        item={deleteTarget}
        membershipYear={selectedYear}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};
