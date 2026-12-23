import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { municipalityService } from '../../services/api';
import { MunicipalityDetails, YearHistoryItem } from '../../types';
import {
  formatDateDDMMYYYY,
  formatDateTimeDDMMYYYY,
  formatINR,
  toTelHref,
} from '../../utils/formatters';
import { Loader2, Phone, Edit, ChevronDown, ChevronUp, Users, History, Plus } from 'lucide-react';

interface MunicipalityViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  municipalityId: string | null;
  membershipYear: number;
  onEdit: (municipalityId: string) => void;
  onAddOrEditYear?: (municipality: {
    id: string;
    municipalityName: string;
    municipalityType: 'Municipality' | 'Municipal Corporation';
    districtId: string;
    districtName: string;
    year: number;
  }) => void;
}

export const MunicipalityViewModal: React.FC<MunicipalityViewModalProps> = ({
  isOpen,
  onClose,
  municipalityId,
  membershipYear,
  onEdit,
  onAddOrEditYear,
}) => {
  const [details, setDetails] = useState<MunicipalityDetails | null>(null);
  const [history, setHistory] = useState<YearHistoryItem[]>([]);
  const [historyTotals, setHistoryTotals] = useState<{ totalMembers: number; totalAmount: number }>({
    totalMembers: 0,
    totalAmount: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDistrictCommittee, setShowDistrictCommittee] = useState(false);

  useEffect(() => {
    if (!isOpen || !municipalityId) return;
    setShowDistrictCommittee(false);

    const fetchDetails = async () => {
      try {
        setIsLoading(true);
        setErrorMsg(null);
        const [res, histRes] = await Promise.all([
          municipalityService.getById(municipalityId, membershipYear),
          municipalityService.getHistory(municipalityId),
        ]);
        setDetails(res.data);
        setHistory(histRes.data.history || []);
        setHistoryTotals(histRes.data.totals || { totalMembers: 0, totalAmount: 0 });
      } catch (err: any) {
        setErrorMsg(err.response?.data?.message || 'Failed to load municipality details.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDetails();
  }, [isOpen, municipalityId, membershipYear]);

  const footer = (
    <>
      <button type="button" onClick={onClose} className="btn-secondary text-xs">
        Close
      </button>
      {municipalityId && (
        <button
          type="button"
          onClick={() => onEdit(municipalityId)}
          className="btn-primary text-xs"
        >
          <Edit className="w-3.5 h-3.5" />
          <span>Edit Municipality</span>
        </button>
      )}
    </>
  );

  const unitRows = [
    {
      designation: 'Unit Secretary',
      name: details?.unitCommittee?.secretaryName,
      phone: details?.unitCommittee?.secretaryPhone,
    },
    {
      designation: 'Unit President',
      name: details?.unitCommittee?.presidentName,
      phone: details?.unitCommittee?.presidentPhone,
    },
  ];

  const districtRows = [
    {
      designation: 'District Secretary',
      name: details?.districtCommittee?.secretaryName,
      phone: details?.districtCommittee?.secretaryPhone,
    },
    {
      designation: 'District President',
      name: details?.districtCommittee?.presidentName,
      phone: details?.districtCommittee?.presidentPhone,
    },
    {
      designation: 'District Cashier',
      name: details?.districtCommittee?.cashierName,
      phone: details?.districtCommittee?.cashierPhone,
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Municipality Details"
      subtitle={
        details
          ? `${details.municipality.municipalityName} • ${details.district.districtName} • Year ${details.membershipYear}`
          : undefined
      }
      maxWidth="3xl"
      footer={footer}
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-2.5">
          <Loader2 className="w-7 h-7 text-[#C92812] animate-spin" />
          <p className="text-xs text-[#777777]">Loading municipality details...</p>
        </div>
      ) : errorMsg ? (
        <div className="p-4 bg-[#FDECEC] border border-[#C62828]/20 text-xs font-semibold text-[#C62828] rounded-md">
          {errorMsg}
        </div>
      ) : details ? (
        <div className="space-y-5">
          {/* Prominent Title */}
          <div className="p-4 rounded-lg bg-[#FBE9E6]/60 border border-[#C92812]/20 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#171717]">
                {details.municipality.municipalityName}
              </h2>
              <p className="text-xs text-[#555555]">
                {details.district.districtName} District • Membership Year {details.membershipYear}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                details.municipality.municipalityType === 'Municipal Corporation'
                  ? 'bg-[#FBE9E6] text-[#C92812]'
                  : 'bg-white border border-[#E3E3E3] text-[#171717]'
              }`}
            >
              {details.municipality.municipalityType}
            </span>
          </div>

          {/* SECTION A: Basic Information */}
          <section className="border border-[#E3E3E3] rounded-lg p-4">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3">
              Section A: Basic Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
              <div>
                <span className="text-[11px] text-[#777777] font-semibold uppercase block">
                  District Name
                </span>
                <span className="font-semibold text-[#171717]">
                  {details.district.districtName}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#777777] font-semibold uppercase block">
                  Municipality Name
                </span>
                <span className="font-semibold text-[#171717]">
                  {details.municipality.municipalityName}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#777777] font-semibold uppercase block">
                  Municipality Type
                </span>
                <span className="font-semibold text-[#171717]">
                  {details.municipality.municipalityType}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#777777] font-semibold uppercase block">
                  Membership Year
                </span>
                <span className="font-semibold text-[#171717]">{details.membershipYear}</span>
              </div>
            </div>
          </section>

          {/* SECTION B: Membership Information */}
          <section className="border border-[#E3E3E3] rounded-lg p-4">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3">
              Section B: Membership Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 rounded-md bg-[#FAF9F7] border border-[#E3E3E3]">
                <span className="text-[11px] text-[#777777] font-semibold uppercase block">
                  Total Members
                </span>
                <span className="text-xl font-extrabold text-[#171717]">
                  {details.membershipRecord
                    ? details.membershipRecord.totalMembers.toLocaleString('en-IN')
                    : 'Not Available'}
                </span>
              </div>
              <div className="p-3 rounded-md bg-[#FAF9F7] border border-[#E3E3E3]">
                <span className="text-[11px] text-[#777777] font-semibold uppercase block">
                  Total Amount
                </span>
                <span className="text-xl font-extrabold text-[#16845B]">
                  {details.membershipRecord
                    ? formatINR(details.membershipRecord.totalAmount)
                    : 'Not Available'}
                </span>
              </div>
            </div>
          </section>

          {/* SECTION C: Conference and Receipt Information */}
          <section className="border border-[#E3E3E3] rounded-lg p-4">
            <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide mb-3">
              Section C: Conference and Receipt Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
              <div>
                <span className="text-[11px] text-[#777777] font-semibold uppercase block">
                  Unit Conference Date
                </span>
                <span className="font-semibold text-[#171717]">
                  {formatDateDDMMYYYY(details.membershipRecord?.unitConferenceDate, 'Not Available')}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#777777] font-semibold uppercase block">
                  District Conference Date
                </span>
                <span className="font-semibold text-[#171717]">
                  {formatDateDDMMYYYY(details.districtCommittee?.districtConferenceDate, 'Not Available')}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#777777] font-semibold uppercase block">
                  Receipt Number
                </span>
                <span className="font-mono font-semibold text-[#171717]">
                  {details.membershipRecord?.receiptNo || 'Not Available'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#777777] font-semibold uppercase block">
                  Receipt Date
                </span>
                <span className="font-semibold text-[#171717]">
                  {formatDateDDMMYYYY(details.membershipRecord?.receiptDate, 'Not Available')}
                </span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-[#E3E3E3] text-sm">
              <span className="text-[11px] text-[#777777] font-semibold uppercase block mb-0.5">
                Remark
              </span>
              <p className="text-[#555555] whitespace-pre-wrap">
                {details.membershipRecord?.remark || 'Not Available'}
              </p>
            </div>
          </section>

          {/* SECTION D: Unit Committee Details */}
          <section className="border border-[#E3E3E3] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-[#F5F5F5] border-b border-[#E3E3E3]">
              <h4 className="text-xs font-bold text-[#C92812] uppercase tracking-wide">
                Section D: Unit Committee Details
              </h4>
            </div>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#FAF9F7] border-b border-[#E3E3E3]">
                  <th className="px-4 py-2 text-left text-xs font-bold text-[#171717]">
                    Designation
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-bold text-[#171717]">Name</th>
                  <th className="px-4 py-2 text-left text-xs font-bold text-[#171717]">
                    Phone Number
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E3E3]">
                {unitRows.map((row) => (
                  <tr key={row.designation}>
                    <td className="px-4 py-2.5 font-semibold text-[#171717]">
                      {row.designation}
                    </td>
                    <td className="px-4 py-2.5 text-[#555555]">
                      {row.name || 'Not Available'}
                    </td>
                    <td className="px-4 py-2.5">
                      {row.phone ? (
                        <a
                          href={toTelHref(row.phone)}
                          className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#C92812] hover:underline"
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
          </section>

          {/* SECTION E: Collapsible District Committee Details */}
          <section className="border border-[#E3E3E3] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowDistrictCommittee((prev) => !prev)}
              className="w-full px-4 py-3 bg-[#F5F5F5] flex items-center justify-between text-left hover:bg-[#EFEFEF] transition-colors"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold text-[#171717] uppercase tracking-wide">
                <Users className="w-4 h-4 text-[#C92812]" />
                <span>Section E: District Committee Details ({details.district.districtName})</span>
              </span>
              {showDistrictCommittee ? (
                <ChevronUp className="w-4 h-4 text-[#555555]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#555555]" />
              )}
            </button>

            {showDistrictCommittee && (
              <div className="border-t border-[#E3E3E3]">
                {details.districtCommittee ? (
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-[#FAF9F7] border-b border-[#E3E3E3]">
                        <th className="px-4 py-2 text-left text-xs font-bold text-[#171717]">
                          Designation
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold text-[#171717]">
                          Name
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold text-[#171717]">
                          Phone Number
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E3E3]">
                      {districtRows.map((row) => (
                        <tr key={row.designation}>
                          <td className="px-4 py-2.5 font-semibold text-[#171717]">
                            {row.designation}
                          </td>
                          <td className="px-4 py-2.5 text-[#555555]">
                            {row.name || 'Not Available'}
                          </td>
                          <td className="px-4 py-2.5">
                            {row.phone ? (
                              <a
                                href={toTelHref(row.phone)}
                                className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#C92812] hover:underline"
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
                ) : (
                  <p className="px-4 py-4 text-xs text-[#777777] text-center">
                    No district committee details have been added yet for {details.district.districtName} ({details.membershipYear}).
                  </p>
                )}
              </div>
            )}
          </section>

          {/* SECTION F: Membership History (All Years) */}
          <section className="border border-[#E3E3E3] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-[#F5F5F5] border-b border-[#E3E3E3] flex flex-wrap items-center justify-between gap-2">
              <h4 className="inline-flex items-center gap-2 text-xs font-bold text-[#C92812] uppercase tracking-wide">
                <History className="w-4 h-4" />
                <span>Section F: Membership History (All Years)</span>
              </h4>
              {onAddOrEditYear && (
                <button
                  type="button"
                  onClick={() =>
                    onAddOrEditYear({
                      id: details.municipality.id,
                      municipalityName: details.municipality.municipalityName,
                      municipalityType: details.municipality.municipalityType,
                      districtId: details.district.id,
                      districtName: details.district.districtName,
                      year: details.membershipYear - 1,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#C92812] text-white text-[11px] font-semibold hover:bg-[#A91F0D] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Year Membership</span>
                </button>
              )}
            </div>

            {history.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF9F7] border-b border-[#E3E3E3]">
                      <th className="px-3 py-2 text-left font-bold text-[#171717]">Year</th>
                      <th className="px-3 py-2 text-right font-bold text-[#171717]">Members</th>
                      <th className="px-3 py-2 text-right font-bold text-[#171717]">Amount</th>
                      <th className="px-3 py-2 text-left font-bold text-[#171717]">Unit Conf.</th>
                      <th className="px-3 py-2 text-left font-bold text-[#171717]">Receipt No.</th>
                      <th className="px-3 py-2 text-left font-bold text-[#171717]">Receipt Date</th>
                      {onAddOrEditYear && (
                        <th className="px-3 py-2 text-center font-bold text-[#171717]">Edit</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E3E3]">
                    {history.map((h) => (
                      <tr
                        key={h.id}
                        className={
                          h.membershipYear === details.membershipYear
                            ? 'bg-[#FBE9E6]/40'
                            : 'hover:bg-[#FAF9F7]'
                        }
                      >
                        <td className="px-3 py-2 font-bold text-[#171717]">{h.membershipYear}</td>
                        <td className="px-3 py-2 text-right font-mono font-semibold">
                          {h.totalMembers.toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-semibold text-[#16845B]">
                          {formatINR(h.totalAmount)}
                        </td>
                        <td className="px-3 py-2 font-mono text-[#555555]">
                          {formatDateDDMMYYYY(h.unitConferenceDate)}
                        </td>
                        <td className="px-3 py-2 font-mono text-[#171717]">
                          {h.receiptNo || '-'}
                        </td>
                        <td className="px-3 py-2 font-mono text-[#555555]">
                          {formatDateDDMMYYYY(h.receiptDate)}
                        </td>
                        {onAddOrEditYear && (
                          <td className="px-3 py-2 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                onAddOrEditYear({
                                  id: details.municipality.id,
                                  municipalityName: details.municipality.municipalityName,
                                  municipalityType: details.municipality.municipalityType,
                                  districtId: details.district.id,
                                  districtName: details.district.districtName,
                                  year: h.membershipYear,
                                })
                              }
                              className="p-1 rounded text-[#C92812] hover:bg-[#FBE9E6]"
                              title={`Edit ${h.membershipYear} record`}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-[#FAF9F7] border-t border-[#E3E3E3] font-bold">
                    <tr>
                      <td className="px-3 py-2 text-[#171717]">All Years</td>
                      <td className="px-3 py-2 text-right font-mono">
                        {historyTotals.totalMembers.toLocaleString('en-IN')}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-[#16845B]">
                        {formatINR(historyTotals.totalAmount)}
                      </td>
                      <td colSpan={onAddOrEditYear ? 4 : 3} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <p className="px-4 py-5 text-xs text-[#777777] text-center">
                No membership history recorded yet for this municipality.
              </p>
            )}
          </section>

          {/* SECTION G: Record Information */}
          <section className="border border-[#E3E3E3] rounded-lg p-4 bg-[#FAF9F7]">
            <h4 className="text-xs font-bold text-[#555555] uppercase tracking-wide mb-2.5">
              Section G: Record Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#777777] font-semibold block">Created Date</span>
                <span className="text-[#171717] font-mono">
                  {formatDateTimeDDMMYYYY(
                    details.membershipRecord?.createdAt || details.municipality.createdAt
                  )}
                </span>
              </div>
              <div>
                <span className="text-[#777777] font-semibold block">Last Updated Date</span>
                <span className="text-[#171717] font-mono">
                  {formatDateTimeDDMMYYYY(
                    details.membershipRecord?.updatedAt || details.municipality.updatedAt
                  )}
                </span>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </Modal>
  );
};
