import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { SearchableSelect } from '../common/SearchableSelect';
import { districtService, municipalityService } from '../../services/api';
import { District, MunicipalityType } from '../../types';
import { useToast } from '../../context/ToastContext';
import { formatDateDDMMYYYY, isValidIndianPhone } from '../../utils/formatters';
import { Loader2, Calendar, ExternalLink } from 'lucide-react';

interface MunicipalityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  municipalityId?: string | null;
  districts: District[];
  availableYears: number[];
  defaultDistrictId: string;
  defaultYear: number;
  onSaved: () => void;
  onEditDistrictCommittee: (districtId: string, year: number) => void;
}

export const MunicipalityFormModal: React.FC<MunicipalityFormModalProps> = ({
  isOpen,
  onClose,
  mode,
  municipalityId,
  districts,
  availableYears,
  defaultDistrictId,
  defaultYear,
  onSaved,
  onEditDistrictCommittee,
}) => {
  const { success, error } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [districtConfDate, setDistrictConfDate] = useState<string | null>(null);
  const [isLoadingDistDate, setIsLoadingDistDate] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    districtId: '',
    municipalityName: '',
    municipalityType: 'Municipality' as MunicipalityType,
    membershipYear: defaultYear,
    totalMembers: '0',
    totalAmount: '0',
    receiptNo: '',
    receiptDate: '',
    unitConferenceDate: '',
    remark: '',
    secretaryName: '',
    secretaryPhone: '',
    presidentName: '',
    presidentPhone: '',
  });

  // Load initial data when opening modal
  useEffect(() => {
    if (!isOpen) return;
    setFieldErrors({});

    if (mode === 'edit' && municipalityId) {
      const fetchDetails = async () => {
        try {
          setIsLoading(true);
          const res = await municipalityService.getById(municipalityId, defaultYear);
          const d = res.data;
          setForm({
            districtId: d.municipality.districtId,
            municipalityName: d.municipality.municipalityName,
            municipalityType: d.municipality.municipalityType,
            membershipYear: d.membershipYear,
            totalMembers: d.membershipRecord ? String(d.membershipRecord.totalMembers) : '0',
            totalAmount: d.membershipRecord ? String(d.membershipRecord.totalAmount) : '0',
            receiptNo: d.membershipRecord?.receiptNo || '',
            receiptDate: d.membershipRecord?.receiptDate || '',
            unitConferenceDate: d.membershipRecord?.unitConferenceDate || '',
            remark: d.membershipRecord?.remark || '',
            secretaryName: d.unitCommittee?.secretaryName || '',
            secretaryPhone: d.unitCommittee?.secretaryPhone || '',
            presidentName: d.unitCommittee?.presidentName || '',
            presidentPhone: d.unitCommittee?.presidentPhone || '',
          });
          setDistrictConfDate(d.districtCommittee?.districtConferenceDate || null);
        } catch (err: any) {
          error(err.response?.data?.message || 'Failed to load municipality details.');
        } finally {
          setIsLoading(false);
        }
      };
      fetchDetails();
    } else {
      const initialDist =
        defaultDistrictId && defaultDistrictId !== 'all'
          ? defaultDistrictId
          : districts[0]?.id || '';
      setForm({
        districtId: initialDist,
        municipalityName: '',
        municipalityType: 'Municipality',
        membershipYear: defaultYear,
        totalMembers: '0',
        totalAmount: '0',
        receiptNo: '',
        receiptDate: '',
        unitConferenceDate: '',
        remark: '',
        secretaryName: '',
        secretaryPhone: '',
        presidentName: '',
        presidentPhone: '',
      });
      setDistrictConfDate(null);
    }
  }, [isOpen, mode, municipalityId, defaultDistrictId, defaultYear]);

  // Auto-fetch district conference date when district or year changes
  useEffect(() => {
    if (!isOpen || !form.districtId || !form.membershipYear) {
      setDistrictConfDate(null);
      return;
    }
    let cancelled = false;
    const fetchDistConf = async () => {
      try {
        setIsLoadingDistDate(true);
        const res = await districtService.getCommittee(form.districtId, form.membershipYear);
        if (!cancelled) {
          setDistrictConfDate(res.data.committee?.districtConferenceDate || null);
        }
      } catch {
        if (!cancelled) setDistrictConfDate(null);
      } finally {
        if (!cancelled) setIsLoadingDistDate(false);
      }
    };
    fetchDistConf();
    return () => {
      cancelled = true;
    };
  }, [isOpen, form.districtId, form.membershipYear]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.districtId) errs.districtId = 'Please select a district.';
    if (!form.municipalityName.trim()) errs.municipalityName = 'Municipality name is required.';

    const membersNum = Number(form.totalMembers);
    if (!Number.isInteger(membersNum) || membersNum < 0) {
      errs.totalMembers = 'Enter a non-negative whole number.';
    }

    const amountNum = Number(form.totalAmount);
    if (!Number.isFinite(amountNum) || amountNum < 0) {
      errs.totalAmount = 'Enter a valid non-negative amount.';
    }

    if (!isValidIndianPhone(form.secretaryPhone)) {
      errs.secretaryPhone = 'Enter a valid 10-digit Indian mobile number (optional +91).';
    }
    if (!isValidIndianPhone(form.presidentPhone)) {
      errs.presidentPhone = 'Enter a valid 10-digit Indian mobile number (optional +91).';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      districtId: form.districtId,
      municipalityName: form.municipalityName.trim(),
      municipalityType: form.municipalityType,
      membershipYear: Number(form.membershipYear),
      totalMembers: Number(form.totalMembers || 0),
      totalAmount: Number(form.totalAmount || 0),
      receiptNo: form.receiptNo.trim() || null,
      receiptDate: form.receiptDate || null,
      unitConferenceDate: form.unitConferenceDate || null,
      remark: form.remark.trim() || null,
      secretaryName: form.secretaryName.trim() || null,
      secretaryPhone: form.secretaryPhone.trim() || null,
      presidentName: form.presidentName.trim() || null,
      presidentPhone: form.presidentPhone.trim() || null,
    };

    try {
      setIsSaving(true);
      if (mode === 'edit' && municipalityId) {
        await municipalityService.update(municipalityId, payload);
        success('Municipality details updated successfully.');
      } else {
        await municipalityService.create(payload);
        success('Municipality added successfully.');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      error(err.response?.data?.message || 'Failed to save municipality details.');
    } finally {
      setIsSaving(false);
    }
  };

  const districtOptions = districts.map((d) => ({
    value: d.id,
    label: d.districtName,
  }));

  const yearChoices = Array.from(
    new Set([form.membershipYear, ...availableYears])
  ).sort((a, b) => b - a);

  const footer = (
    <>
      <button type="button" onClick={onClose} className="btn-secondary text-xs" disabled={isSaving}>
        Cancel
      </button>
      <button
        type="submit"
        form="municipality-form"
        className="btn-primary text-xs"
        disabled={isSaving || isLoading}
      >
        {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        <span>{mode === 'edit' ? 'Update Municipality' : 'Save Municipality'}</span>
      </button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'edit' ? 'Edit Municipality' : 'Add Municipality'}
      subtitle={
        mode === 'edit'
          ? `Update municipality, membership (${form.membershipYear}), and unit committee details`
          : 'Add a new municipality or municipal corporation record'
      }
      maxWidth="4xl"
      footer={footer}
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-14 gap-2.5">
          <Loader2 className="w-7 h-7 text-[#C92812] animate-spin" />
          <p className="text-xs text-[#777777]">Loading municipality information...</p>
        </div>
      ) : (
        <form id="municipality-form" onSubmit={handleSubmit} className="space-y-5">
          {/* SECTION A: BASIC INFORMATION */}
          <div className="p-4 rounded-lg border border-[#E3E3E3]">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3.5">
              Section A: Basic Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  District Name <span className="text-[#C62828]">*</span>
                </label>
                <SearchableSelect
                  options={districtOptions}
                  value={form.districtId}
                  onChange={(val) => setForm((prev) => ({ ...prev, districtId: val }))}
                  placeholder="Select district"
                  searchPlaceholder="Search West Bengal district..."
                />
                {fieldErrors.districtId && (
                  <p className="text-[11px] text-[#C62828] mt-1">{fieldErrors.districtId}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Municipality Name <span className="text-[#C62828]">*</span>
                </label>
                <input
                  type="text"
                  value={form.municipalityName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, municipalityName: e.target.value }))
                  }
                  placeholder="Enter municipality or corporation name"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
                {fieldErrors.municipalityName && (
                  <p className="text-[11px] text-[#C62828] mt-1">{fieldErrors.municipalityName}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Municipality Type <span className="text-[#C62828]">*</span>
                </label>
                <select
                  value={form.municipalityType}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      municipalityType: e.target.value as MunicipalityType,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E3E3E3] rounded-md"
                >
                  <option value="Municipality">Municipality</option>
                  <option value="Municipal Corporation">Municipal Corporation</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Membership Year <span className="text-[#C62828]">*</span>
                </label>
                <select
                  value={form.membershipYear}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, membershipYear: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E3E3E3] rounded-md"
                >
                  {yearChoices.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* SECTION B: MEMBERSHIP AND FINANCIAL DETAILS */}
          <div className="p-4 rounded-lg border border-[#E3E3E3]">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3.5">
              Section B: Membership and Financial Details
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Total Members <span className="text-[#C62828]">*</span>
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={form.totalMembers}
                  onChange={(e) => setForm((prev) => ({ ...prev, totalMembers: e.target.value }))}
                  placeholder="0"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
                {fieldErrors.totalMembers && (
                  <p className="text-[11px] text-[#C62828] mt-1">{fieldErrors.totalMembers}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Total Amount (INR ₹) <span className="text-[#C62828]">*</span>
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.totalAmount}
                  onChange={(e) => setForm((prev) => ({ ...prev, totalAmount: e.target.value }))}
                  placeholder="0.00"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
                {fieldErrors.totalAmount && (
                  <p className="text-[11px] text-[#C62828] mt-1">{fieldErrors.totalAmount}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Receipt Number
                </label>
                <input
                  type="text"
                  value={form.receiptNo}
                  onChange={(e) => setForm((prev) => ({ ...prev, receiptNo: e.target.value }))}
                  placeholder="e.g., 00125 (leading zeros preserved)"
                  className="w-full px-3 py-2 text-sm font-mono border border-[#E3E3E3] rounded-md"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Receipt Date
                </label>
                <input
                  type="date"
                  value={form.receiptDate}
                  onChange={(e) => setForm((prev) => ({ ...prev, receiptDate: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
              </div>
            </div>
          </div>

          {/* SECTION C: CONFERENCE DETAILS */}
          <div className="p-4 rounded-lg border border-[#E3E3E3]">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3.5">
              Section C: Conference Details
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Unit Conference Date
                </label>
                <input
                  type="date"
                  value={form.unitConferenceDate}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, unitConferenceDate: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-[#555555] uppercase">
                    District Conference Date (Read-only)
                  </label>
                  {form.districtId && (
                    <button
                      type="button"
                      onClick={() => onEditDistrictCommittee(form.districtId, form.membershipYear)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C92812] hover:underline"
                    >
                      <span>Edit district details</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 px-3 py-2 text-sm bg-[#F5F5F5] border border-[#E3E3E3] rounded-md text-[#555555]">
                  <Calendar className="w-4 h-4 text-[#C92812]" />
                  <span>
                    {isLoadingDistDate
                      ? 'Loading...'
                      : districtConfDate
                      ? formatDateDDMMYYYY(districtConfDate)
                      : 'Not set for this district & year'}
                  </span>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Remark
                </label>
                <textarea
                  rows={2}
                  value={form.remark}
                  onChange={(e) => setForm((prev) => ({ ...prev, remark: e.target.value }))}
                  placeholder="Optional administrative remarks or notes..."
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
              </div>
            </div>
          </div>

          {/* SECTION D: UNIT COMMITTEE DETAILS */}
          <div className="p-4 rounded-lg border border-[#E3E3E3]">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3.5">
              Section D: Unit Committee Details (Optional)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Unit Secretary Name
                </label>
                <input
                  type="text"
                  value={form.secretaryName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, secretaryName: e.target.value }))
                  }
                  placeholder="Enter secretary name"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Unit Secretary Phone Number
                </label>
                <input
                  type="tel"
                  value={form.secretaryPhone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, secretaryPhone: e.target.value }))
                  }
                  placeholder="+91 9876543210"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
                {fieldErrors.secretaryPhone && (
                  <p className="text-[11px] text-[#C62828] mt-1">{fieldErrors.secretaryPhone}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Unit President Name
                </label>
                <input
                  type="text"
                  value={form.presidentName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, presidentName: e.target.value }))
                  }
                  placeholder="Enter president name"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Unit President Phone Number
                </label>
                <input
                  type="tel"
                  value={form.presidentPhone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, presidentPhone: e.target.value }))
                  }
                  placeholder="+91 9876543210"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
                {fieldErrors.presidentPhone && (
                  <p className="text-[11px] text-[#C62828] mt-1">{fieldErrors.presidentPhone}</p>
                )}
              </div>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
};
