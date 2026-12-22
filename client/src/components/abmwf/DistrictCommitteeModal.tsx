import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { districtService } from '../../services/api';
import { DistrictCommittee } from '../../types';
import { useToast } from '../../context/ToastContext';
import { formatDateDDMMYYYY, isValidIndianPhone, toTelHref } from '../../utils/formatters';
import { Loader2, Phone, Edit, Plus, Calendar, Users } from 'lucide-react';

interface DistrictCommitteeModalProps {
  isOpen: boolean;
  onClose: () => void;
  districtId: string;
  districtName: string;
  membershipYear: number;
  initialEditMode?: boolean;
  onSaved?: () => void;
}

export const DistrictCommitteeModal: React.FC<DistrictCommitteeModalProps> = ({
  isOpen,
  onClose,
  districtId,
  districtName,
  membershipYear,
  initialEditMode = false,
  onSaved,
}) => {
  const { success, error } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(initialEditMode);
  const [committee, setCommittee] = useState<DistrictCommittee | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [form, setForm] = useState({
    districtConferenceDate: '',
    secretaryName: '',
    secretaryPhone: '',
    presidentName: '',
    presidentPhone: '',
    cashierName: '',
    cashierPhone: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const fetchCommittee = async () => {
    if (!districtId) return;
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await districtService.getCommittee(districtId, membershipYear);
      const c = res.data.committee;
      setCommittee(c);
      setForm({
        districtConferenceDate: c?.districtConferenceDate || '',
        secretaryName: c?.secretaryName || '',
        secretaryPhone: c?.secretaryPhone || '',
        presidentName: c?.presidentName || '',
        presidentPhone: c?.presidentPhone || '',
        cashierName: c?.cashierName || '',
        cashierPhone: c?.cashierPhone || '',
      });
    } catch (err: any) {
      setLoadError(err.response?.data?.message || 'Failed to load district committee details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && districtId) {
      setIsEditing(initialEditMode);
      setFieldErrors({});
      fetchCommittee();
    }
  }, [isOpen, districtId, membershipYear, initialEditMode]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!isValidIndianPhone(form.secretaryPhone)) {
      errs.secretaryPhone = 'Enter a valid 10-digit Indian mobile number (optional +91).';
    }
    if (!isValidIndianPhone(form.presidentPhone)) {
      errs.presidentPhone = 'Enter a valid 10-digit Indian mobile number (optional +91).';
    }
    if (!isValidIndianPhone(form.cashierPhone)) {
      errs.cashierPhone = 'Enter a valid 10-digit Indian mobile number (optional +91).';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setIsSaving(true);
      const res = await districtService.saveCommittee(
        districtId,
        {
          membershipYear,
          districtConferenceDate: form.districtConferenceDate || null,
          secretaryName: form.secretaryName.trim() || null,
          secretaryPhone: form.secretaryPhone.trim() || null,
          presidentName: form.presidentName.trim() || null,
          presidentPhone: form.presidentPhone.trim() || null,
          cashierName: form.cashierName.trim() || null,
          cashierPhone: form.cashierPhone.trim() || null,
        },
        Boolean(committee)
      );
      setCommittee(res.data);
      setIsEditing(false);
      success('District committee details saved successfully.');
      onSaved?.();
    } catch (err: any) {
      error(err.response?.data?.message || 'Failed to save district committee details.');
    } finally {
      setIsSaving(false);
    }
  };

  const committeeRows = [
    {
      designation: 'District Secretary',
      name: committee?.secretaryName,
      phone: committee?.secretaryPhone,
    },
    {
      designation: 'District President',
      name: committee?.presidentName,
      phone: committee?.presidentPhone,
    },
    {
      designation: 'District Cashier',
      name: committee?.cashierName,
      phone: committee?.cashierPhone,
    },
  ];

  const footer = isEditing ? (
    <>
      <button
        key="cancel-committee-btn"
        type="button"
        onClick={() => {
          setFieldErrors({});
          setIsEditing(false);
        }}
        className="btn-secondary text-xs"
        disabled={isSaving}
      >
        Cancel
      </button>
      <button
        key="submit-committee-btn"
        type="submit"
        form="district-committee-form"
        className="btn-primary text-xs"
        disabled={isSaving}
      >
        {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        <span>{committee ? 'Update Details' : 'Save Details'}</span>
      </button>
    </>
  ) : (
    <>
      <button
        key="close-committee-btn"
        type="button"
        onClick={onClose}
        className="btn-secondary text-xs"
      >
        Close
      </button>
      {committee ? (
        <button
          key="edit-committee-btn"
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsEditing(true);
          }}
          className="btn-primary text-xs"
        >
          <Edit className="w-3.5 h-3.5" />
          <span>Edit Committee</span>
        </button>
      ) : (
        !isLoading &&
        !loadError && (
          <button
            key="add-committee-btn"
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsEditing(true);
            }}
            className="btn-primary text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Committee Details</span>
          </button>
        )
      )}
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="District Committee Details"
      subtitle={`${districtName} • Membership Year ${membershipYear}`}
      maxWidth="2xl"
      footer={footer}
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-10 gap-2.5">
          <Loader2 className="w-7 h-7 text-[#C92812] animate-spin" />
          <p className="text-xs text-[#777777]">Loading district committee details...</p>
        </div>
      ) : loadError ? (
        <div className="p-4 rounded-md bg-[#FDECEC] border border-[#C62828]/20 text-xs text-[#C62828] font-medium">
          {loadError}
        </div>
      ) : isEditing ? (
        <form id="district-committee-form" onSubmit={handleSave} className="space-y-5">
          {/* Section A: District Information */}
          <div className="p-4 rounded-lg border border-[#E3E3E3] bg-[#FAF9F7]">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3">
              Section A: District Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#555555] uppercase mb-1">
                  District Name
                </label>
                <input
                  type="text"
                  value={districtName}
                  readOnly
                  className="w-full px-3 py-2 text-sm bg-[#F5F5F5] border border-[#E3E3E3] rounded-md text-[#555555] cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#555555] uppercase mb-1">
                  Membership Year
                </label>
                <input
                  type="text"
                  value={membershipYear}
                  readOnly
                  className="w-full px-3 py-2 text-sm bg-[#F5F5F5] border border-[#E3E3E3] rounded-md text-[#555555] cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  District Conference Date
                </label>
                <input
                  type="date"
                  value={form.districtConferenceDate}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, districtConferenceDate: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E3E3E3] rounded-md text-[#171717]"
                />
              </div>
            </div>
            <p className="text-[11px] text-[#777777] mt-2">
              This conference date is centrally maintained and automatically reflected across all municipalities in {districtName} for {membershipYear}.
            </p>
          </div>

          {/* Section B: District Secretary */}
          <div className="p-4 rounded-lg border border-[#E3E3E3]">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3">
              Section B: District Secretary
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Secretary Name
                </label>
                <input
                  type="text"
                  value={form.secretaryName}
                  onChange={(e) => setForm((prev) => ({ ...prev, secretaryName: e.target.value }))}
                  placeholder="Enter full name"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Secretary Phone Number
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
            </div>
          </div>

          {/* Section C: District President */}
          <div className="p-4 rounded-lg border border-[#E3E3E3]">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3">
              Section C: District President
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  President Name
                </label>
                <input
                  type="text"
                  value={form.presidentName}
                  onChange={(e) => setForm((prev) => ({ ...prev, presidentName: e.target.value }))}
                  placeholder="Enter full name"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  President Phone Number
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

          {/* Section D: District Cashier */}
          <div className="p-4 rounded-lg border border-[#E3E3E3]">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3">
              Section D: District Cashier
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Cashier Name
                </label>
                <input
                  type="text"
                  value={form.cashierName}
                  onChange={(e) => setForm((prev) => ({ ...prev, cashierName: e.target.value }))}
                  placeholder="Enter full name"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#171717] uppercase mb-1">
                  Cashier Phone Number
                </label>
                <input
                  type="tel"
                  value={form.cashierPhone}
                  onChange={(e) => setForm((prev) => ({ ...prev, cashierPhone: e.target.value }))}
                  placeholder="+91 9876543210"
                  className="w-full px-3 py-2 text-sm border border-[#E3E3E3] rounded-md"
                />
                {fieldErrors.cashierPhone && (
                  <p className="text-[11px] text-[#C62828] mt-1">{fieldErrors.cashierPhone}</p>
                )}
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          {/* Summary Header */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-lg bg-[#FAF9F7] border border-[#E3E3E3]">
            <div>
              <span className="text-[11px] font-semibold text-[#777777] uppercase block">
                District Name
              </span>
              <span className="text-sm font-bold text-[#171717]">{districtName}</span>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-[#777777] uppercase block">
                Membership Year
              </span>
              <span className="text-sm font-bold text-[#171717]">{membershipYear}</span>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-[#777777] uppercase block">
                District Conference Date
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#C92812]">
                <Calendar className="w-3.5 h-3.5" />
                {committee?.districtConferenceDate
                  ? formatDateDDMMYYYY(committee.districtConferenceDate)
                  : 'Not Available'}
              </span>
            </div>
          </div>

          {committee ? (
            <div className="border border-[#E3E3E3] rounded-lg overflow-hidden">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-[#F5F5F5] border-b border-[#E3E3E3]">
                    <th className="px-4 py-2.5 text-left text-xs font-bold text-[#171717] uppercase">
                      Designation
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-bold text-[#171717] uppercase">
                      Name
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-bold text-[#171717] uppercase">
                      Phone Number
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E3E3]">
                  {committeeRows.map((row) => (
                    <tr key={row.designation} className="hover:bg-[#FAF9F7]">
                      <td className="px-4 py-3 font-semibold text-[#171717]">
                        {row.designation}
                      </td>
                      <td className="px-4 py-3 text-[#555555]">
                        {row.name || 'Not Available'}
                      </td>
                      <td className="px-4 py-3">
                        {row.phone ? (
                          <a
                            href={toTelHref(row.phone)}
                            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#C92812] hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{row.phone}</span>
                          </a>
                        ) : (
                          <span className="text-[#777777]">Not Available</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-10 px-4 text-center rounded-lg border border-dashed border-[#CFCFCF] bg-[#FAF9F7]">
              <Users className="w-8 h-8 text-[#777777] mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#171717]">
                No district committee details have been added yet.
              </p>
              <p className="text-xs text-[#777777] mt-1">
                Click "Add Committee Details" below to enter the district conference date and committee contacts for {membershipYear}.
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
