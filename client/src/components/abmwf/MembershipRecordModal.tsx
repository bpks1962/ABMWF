import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { YearSelect } from '../common/YearSelect';
import { municipalityService } from '../../services/api';
import { MunicipalityType } from '../../types';
import { useToast } from '../../context/ToastContext';
import { formatDateDDMMYYYY, isValidIndianPhone } from '../../utils/formatters';
import { Loader2, Calendar } from 'lucide-react';

interface MembershipRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  municipalityId: string | null;
  municipalityName?: string;
  districtName?: string;
  municipalityType?: MunicipalityType;
  districtId?: string;
  initialYear: number;
  availableYears: number[];
  onSaved: () => void;
}

/**
 * Focused modal to add or update membership & optional unit committee details
 * for ANY specific (previous, current, or future) membership year without
 * changing the municipality's master name or district.
 */
export const MembershipRecordModal: React.FC<MembershipRecordModalProps> = ({
  isOpen,
  onClose,
  municipalityId,
  municipalityName = '',
  districtName = '',
  municipalityType = 'Municipality',
  districtId,
  initialYear,
  availableYears,
  onSaved,
}) => {
  const { success, error } = useToast();
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [existingRecordFound, setExistingRecordFound] = useState(false);
  const [districtConfDate, setDistrictConfDate] = useState<string | null>(null);
  const [resolvedDistrictId, setResolvedDistrictId] = useState<string>(districtId || '');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    totalMembers: '0',
    totalAmount: '0',
    unitConferenceDate: '',
    receiptNo: '',
    receiptDate: '',
    remark: '',
    secretaryName: '',
    secretaryPhone: '',
    presidentName: '',
    presidentPhone: '',
  });

  useEffect(() => {
    if (isOpen) {
      setSelectedYear(initialYear);
      setFieldErrors({});
    }
  }, [isOpen, initialYear, municipalityId]);

  useEffect(() => {
    if (!isOpen || !municipalityId || !selectedYear) return;
    let cancelled = false;

    const loadYearDetails = async () => {
      try {
        setIsLoading(true);
        const res = await municipalityService.getById(municipalityId, selectedYear);
        if (cancelled) return;
        const d = res.data;
        setExistingRecordFound(Boolean(d.membershipRecord));
        setResolvedDistrictId(d.municipality.districtId);
        setDistrictConfDate(d.districtCommittee?.districtConferenceDate || null);
        setForm({
          totalMembers: d.membershipRecord ? String(d.membershipRecord.totalMembers) : '0',
          totalAmount: d.membershipRecord ? String(d.membershipRecord.totalAmount) : '0',
          unitConferenceDate: d.membershipRecord?.unitConferenceDate || '',
          receiptNo: d.membershipRecord?.receiptNo || '',
          receiptDate: d.membershipRecord?.receiptDate || '',
          remark: d.membershipRecord?.remark || '',
          secretaryName: d.unitCommittee?.secretaryName || '',
          secretaryPhone: d.unitCommittee?.secretaryPhone || '',
          presidentName: d.unitCommittee?.presidentName || '',
          presidentPhone: d.unitCommittee?.presidentPhone || '',
        });
      } catch (err: any) {
        if (!cancelled) {
          error(err.response?.data?.message || 'Failed to load year membership details.');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadYearDetails();
    return () => {
      cancelled = true;
    };
  }, [isOpen, municipalityId, selectedYear]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!Number.isInteger(selectedYear) || selectedYear < 1950 || selectedYear > 2100) {
      errs.membershipYear = 'Enter a valid year between 1950 and 2100.';
    }
    const membersNum = Number(form.totalMembers);
    if (!Number.isInteger(membersNum) || membersNum < 0) {
      errs.totalMembers = 'Enter a non-negative whole number.';
    }
    const amountNum = Number(form.totalAmount);
    if (!Number.isFinite(amountNum) || amountNum < 0) {
      errs.totalAmount = 'Enter a valid non-negative amount.';
    }
    if (!isValidIndianPhone(form.secretaryPhone)) {
      errs.secretaryPhone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!isValidIndianPhone(form.presidentPhone)) {
      errs.presidentPhone = 'Enter a valid 10-digit Indian mobile number.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!municipalityId || !validate()) return;

    try {
      setIsSaving(true);
      await municipalityService.update(municipalityId, {
        districtId: resolvedDistrictId || districtId || '',
        municipalityName,
        municipalityType,
        membershipYear: selectedYear,
        totalMembers: Number(form.totalMembers || 0),
        totalAmount: Number(form.totalAmount || 0),
        unitConferenceDate: form.unitConferenceDate || null,
        receiptNo: form.receiptNo.trim() || null,
        receiptDate: form.receiptDate || null,
        remark: form.remark.trim() || null,
        secretaryName: form.secretaryName.trim() || null,
        secretaryPhone: form.secretaryPhone.trim() || null,
        presidentName: form.presidentName.trim() || null,
        presidentPhone: form.presidentPhone.trim() || null,
      });
      success(
        existingRecordFound
          ? `Membership details updated for ${municipalityName} (${selectedYear}).`
          : `Membership details added for ${municipalityName} (${selectedYear}).`
      );
      onSaved();
      onClose();
    } catch (err: any) {
      error(err.response?.data?.message || 'Failed to save year membership details.');
    } finally {
      setIsSaving(false);
    }
  };

  const footer = (
    <>
      <button
        key="cancel-year-btn"
        type="button"
        onClick={onClose}
        className="btn-secondary text-xs"
        disabled={isSaving}
      >
        Cancel
      </button>
      <button
        key="save-year-btn"
        type="submit"
        form="year-membership-form"
        className="btn-primary text-xs"
        disabled={isSaving || isLoading}
      >
        {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        <span>
          {existingRecordFound ? `Update ${selectedYear} Details` : `Save ${selectedYear} Details`}
        </span>
      </button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={existingRecordFound ? `Edit Year Membership (${selectedYear})` : 'Add Year Membership'}
      subtitle={`${municipalityName}${districtName ? ` • ${districtName}` : ''}`}
      maxWidth="3xl"
      footer={footer}
    >
      <form id="year-membership-form" onSubmit={handleSave} className="space-y-4">
        {/* Year selector */}
        <div className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E3E3E3] grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
              Membership Year <span className="text-[#C62828]">*</span>
            </label>
            <YearSelect
              value={selectedYear}
              onChange={(yr) => setSelectedYear(yr)}
              availableYears={availableYears}
            />
            {fieldErrors.membershipYear && (
              <p className="text-[11px] text-[#C62828] mt-1">{fieldErrors.membershipYear}</p>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <span className="text-[11px] font-semibold text-[#777777] uppercase">
              District Conf. Date ({selectedYear})
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#171717] mt-1">
              <Calendar className="w-4 h-4 text-[#C92812]" />
              {districtConfDate ? formatDateDDMMYYYY(districtConfDate) : 'Not set'}
            </span>
            <p className="text-[11px] mt-1 font-medium">
              {existingRecordFound ? (
                <span className="text-[#16845B]">
                  Existing record found for {selectedYear} — editing will update it.
                </span>
              ) : (
                <span className="text-[#C77A00]">
                  No record yet for {selectedYear} — saving will create a new record.
                </span>
              )}
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2">
            <Loader2 className="w-6 h-6 text-[#C92812] animate-spin" />
            <span className="text-xs text-[#777777]">Loading {selectedYear} details...</span>
          </div>
        ) : (
          <>
            {/* Membership & Receipt */}
            <div className="p-4 rounded-lg border border-[#E3E3E3]">
              <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3">
                Membership, Financial &amp; Receipt Details
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                    Total Members <span className="text-[#C62828]">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={form.totalMembers}
                    onChange={(e) => setForm((p) => ({ ...p, totalMembers: e.target.value }))}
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
                    onChange={(e) => setForm((p) => ({ ...p, totalAmount: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                  />
                  {fieldErrors.totalAmount && (
                    <p className="text-[11px] text-[#C62828] mt-1">{fieldErrors.totalAmount}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                    Unit Conference Date
                  </label>
                  <input
                    type="date"
                    value={form.unitConferenceDate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, unitConferenceDate: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                    Receipt Number
                  </label>
                  <input
                    type="text"
                    value={form.receiptNo}
                    onChange={(e) => setForm((p) => ({ ...p, receiptNo: e.target.value }))}
                    placeholder="Leading zeros preserved"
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
                    onChange={(e) => setForm((p) => ({ ...p, receiptDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                    Remark
                  </label>
                  <textarea
                    rows={2}
                    value={form.remark}
                    onChange={(e) => setForm((p) => ({ ...p, remark: e.target.value }))}
                    placeholder="Optional notes for this membership year..."
                    className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                  />
                </div>
              </div>
            </div>

            {/* Optional Unit Committee for this year */}
            <div className="p-4 rounded-lg border border-[#E3E3E3]">
              <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3">
                Unit Committee Details for {selectedYear} (Optional)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                    Unit Secretary Name
                  </label>
                  <input
                    type="text"
                    value={form.secretaryName}
                    onChange={(e) => setForm((p) => ({ ...p, secretaryName: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                    Unit Secretary Phone
                  </label>
                  <input
                    type="tel"
                    value={form.secretaryPhone}
                    onChange={(e) => setForm((p) => ({ ...p, secretaryPhone: e.target.value }))}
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
                    onChange={(e) => setForm((p) => ({ ...p, presidentName: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                    Unit President Phone
                  </label>
                  <input
                    type="tel"
                    value={form.presidentPhone}
                    onChange={(e) => setForm((p) => ({ ...p, presidentPhone: e.target.value }))}
                    placeholder="+91 9876543210"
                    className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                  />
                  {fieldErrors.presidentPhone && (
                    <p className="text-[11px] text-[#C62828] mt-1">{fieldErrors.presidentPhone}</p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
};
