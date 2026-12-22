import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { municipalityService } from '../../services/api';
import { MunicipalityListItem } from '../../types';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';

interface DeleteMunicipalityModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: MunicipalityListItem | null;
  membershipYear: number;
  onConfirm: (options: { year?: number; permanent?: boolean }) => Promise<void>;
}

export const DeleteMunicipalityModal: React.FC<DeleteMunicipalityModalProps> = ({
  isOpen,
  onClose,
  item,
  membershipYear,
  onConfirm,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [canPermanentDelete, setCanPermanentDelete] = useState(false);
  const [permanentMode, setPermanentMode] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!isOpen || !item) return;
    setPermanentMode(false);
    setCanPermanentDelete(false);

    const checkRecords = async () => {
      try {
        setChecking(true);
        const res = await municipalityService.getById(item.id, membershipYear);
        const recCount = res.data.municipality.associatedRecordsCount || 0;
        const unitCount = res.data.municipality.associatedCommitteesCount || 0;
        const noHistory = recCount === 0 && unitCount === 0;
        setCanPermanentDelete(noHistory);
        if (noHistory) {
          setPermanentMode(true);
        }
      } catch {
        setCanPermanentDelete(false);
      } finally {
        setChecking(false);
      }
    };

    checkRecords();
  }, [isOpen, item, membershipYear]);

  if (!item) return null;

  const hasYearRecord = item.hasMembershipRecord;

  const handleConfirm = async () => {
    try {
      setIsDeleting(true);
      if (permanentMode && canPermanentDelete) {
        await onConfirm({ permanent: true });
      } else {
        await onConfirm({ year: membershipYear, permanent: false });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const footer = (
    <>
      <button
        type="button"
        onClick={onClose}
        className="btn-secondary text-xs"
        disabled={isDeleting}
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={handleConfirm}
        className="btn-danger text-xs"
        disabled={isDeleting || checking || (!hasYearRecord && !canPermanentDelete)}
      >
        {isDeleting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Trash2 className="w-3.5 h-3.5" />
        )}
        <span>
          {permanentMode && canPermanentDelete
            ? 'Permanently Delete Municipality'
            : `Delete ${membershipYear} Record`}
        </span>
      </button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Confirm Deletion"
      maxWidth="md"
      footer={footer}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3.5 rounded-lg bg-[#FDECEC] border border-[#C62828]/20">
          <AlertTriangle className="w-5 h-5 text-[#C62828] flex-shrink-0 mt-0.5" />
          <div className="text-xs text-[#171717] leading-relaxed">
            <p className="font-bold text-[#C62828]">Please review before confirming</p>
            <p className="mt-1 text-[#555555]">
              {permanentMode && canPermanentDelete
                ? 'This municipality has no historical membership or committee records. Confirming will permanently remove the municipality entry.'
                : hasYearRecord
                ? `Only the membership record for ${membershipYear} will be deleted. Historical membership records from other years and committee records will be preserved.`
                : `No membership record exists for ${membershipYear}, and permanent deletion is blocked because historical records exist.`}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E3E3E3] space-y-1.5 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-[#777777] text-xs font-semibold">Municipality</span>
            <span className="font-bold text-[#171717] text-right">{item.municipalityName}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[#777777] text-xs font-semibold">District</span>
            <span className="font-semibold text-[#171717] text-right">{item.districtName}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[#777777] text-xs font-semibold">Membership Year</span>
            <span className="font-semibold text-[#C92812] text-right">{membershipYear}</span>
          </div>
        </div>

        {canPermanentDelete && hasYearRecord && (
          <label className="flex items-start gap-2.5 p-3 rounded-md border border-[#E3E3E3] cursor-pointer hover:bg-[#FAF9F7]">
            <input
              type="checkbox"
              checked={permanentMode}
              onChange={(e) => setPermanentMode(e.target.checked)}
              className="mt-0.5 rounded border-[#E3E3E3] text-[#C62828]"
            />
            <span className="text-xs text-[#555555]">
              <strong className="text-[#171717] block">Permanently delete municipality</strong>
              Available only because no other historical records exist.
            </span>
          </label>
        )}
      </div>
    </Modal>
  );
};
