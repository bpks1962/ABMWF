import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { dashboardService, districtService } from '../services/api';
import { DashboardStats, District } from '../types';
import { useToast } from '../context/ToastContext';
import { DistrictCommitteeModal } from '../components/abmwf/DistrictCommitteeModal';
import { MunicipalityFormModal } from '../components/abmwf/MunicipalityFormModal';
import { formatINR, getCurrentYear } from '../utils/formatters';
import {
  MapPin,
  Building2,
  Landmark,
  Users,
  IndianRupee,
  Plus,
  ArrowRight,
  Calendar,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { error } = useToast();
  const currentYear = getCurrentYear();

  const [districts, setDistricts] = useState<District[]>([]);
  const [availableYears, setAvailableYears] = useState<number[]>(() => {
    const yrs: number[] = [];
    for (let y = currentYear + 2; y >= currentYear - 5; y -= 1) yrs.push(y);
    return yrs;
  });

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState<boolean>(true);

  const [districtCommitteeModal, setDistrictCommitteeModal] = useState<{
    open: boolean;
    districtId: string;
    districtName: string;
    year: number;
    editMode: boolean;
  }>({ open: false, districtId: '', districtName: '', year: currentYear, editMode: false });

  const [addModalOpen, setAddModalOpen] = useState(false);

  useEffect(() => {
    const loadDistricts = async () => {
      try {
        const res = await districtService.getAll();
        setDistricts(res.data || []);
      } catch (err: any) {
        error(err.response?.data?.message || 'Failed to load districts.');
      }
    };
    loadDistricts();
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const res = await dashboardService.getStats({ year: currentYear });
      setStats(res.data);
      if (res.data.availableYears?.length) {
        setAvailableYears(res.data.availableYears);
      }
    } catch (err: any) {
      error(err.response?.data?.message || 'Failed to load dashboard statistics.');
    } finally {
      setStatsLoading(false);
    }
  }, [currentYear, error]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const openDistrictCommittee = (districtId: string, year: number, editMode = false) => {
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

  const summaryCards = [
    {
      title: 'Total Districts',
      value: statsLoading ? '—' : (stats?.totalDistricts ?? 0).toLocaleString('en-IN'),
      icon: MapPin,
      lightBg: 'bg-[#FBE9E6]',
      textColor: 'text-[#C92812]',
    },
    {
      title: 'Total Municipalities',
      value: statsLoading ? '—' : (stats?.totalMunicipalities ?? 0).toLocaleString('en-IN'),
      icon: Building2,
      lightBg: 'bg-[#FBE9E6]',
      textColor: 'text-[#C92812]',
    },
    {
      title: 'Total Municipal Corporations',
      value: statsLoading ? '—' : (stats?.totalMunicipalCorporations ?? 0).toLocaleString('en-IN'),
      icon: Landmark,
      lightBg: 'bg-[#FFF4D6]',
      textColor: 'text-[#C77A00]',
    },
    {
      title: 'Total Members',
      value: statsLoading ? '—' : (stats?.totalMembers ?? 0).toLocaleString('en-IN'),
      icon: Users,
      lightBg: 'bg-[#E8F5EF]',
      textColor: 'text-[#16845B]',
    },
    {
      title: 'Total Amount',
      value: statsLoading ? '—' : formatINR(stats?.totalAmount ?? 0),
      icon: IndianRupee,
      lightBg: 'bg-[#E8F5EF]',
      textColor: 'text-[#16845B]',
      isCurrency: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="bg-white p-5 sm:p-6 rounded-xl border border-[#E3E3E3] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#C92812] uppercase tracking-wide">
            <Calendar className="w-3.5 h-3.5" />
            <span>Membership Year: {currentYear}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#171717] mt-1">
            All Bengal Municipal Workmens Federation — Operations
          </h2>
          <p className="text-xs text-[#555555] mt-0.5">
            State-wide summary statistics across all districts of West Bengal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="btn-primary text-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Municipality</span>
          </button>
          <Link to="/municipalities" className="btn-secondary text-xs">
            <Building2 className="w-4 h-4 text-[#C92812]" />
            <span>Municipality List</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white p-5 rounded-xl border border-[#E3E3E3] shadow-2xs hover:border-[#CFCFCF] transition-all flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <span className="text-[11px] font-semibold text-[#555555] uppercase tracking-wide leading-snug">
                  {card.title}
                </span>
                <div className={`p-2 rounded-md flex-shrink-0 ${card.lightBg}`}>
                  <Icon className={`w-4 h-4 ${card.textColor}`} />
                </div>
              </div>
              <p
                className={`font-extrabold text-[#171717] tracking-tight break-words ${
                  card.isCurrency ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Quick Navigation Card */}
      <div className="bg-white p-5 sm:p-6 rounded-xl border border-[#E3E3E3] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#171717]">
            Manage Municipalities, Financial Records &amp; Unit Committees
          </h3>
          <p className="text-xs text-[#555555] mt-1">
            Open the full Municipality List to filter by district &amp; year, search, sort, add/edit/delete records, view unit &amp; district committees, export Excel/PDF reports, or print.
          </p>
        </div>
        <Link
          to="/municipalities"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FBE9E6] text-[#C92812] text-xs font-bold hover:bg-[#F7DCD7] transition-colors whitespace-nowrap"
        >
          <span>Open Municipality List</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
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
        onSaved={fetchStats}
      />

      {/* Add Municipality Modal */}
      <MunicipalityFormModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        mode="create"
        municipalityId={null}
        districts={districts}
        availableYears={availableYears}
        defaultDistrictId="all"
        defaultYear={currentYear}
        onSaved={fetchStats}
        onEditDistrictCommittee={(distId, yr) =>
          openDistrictCommittee(distId, yr, true)
        }
      />
    </div>
  );
};
