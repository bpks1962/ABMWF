export type MunicipalityType = 'Municipality' | 'Municipal Corporation';

export interface Admin {
  id: string;
  email: string;
  username?: string;
  role: string;
}

export interface District {
  id: string;
  districtName: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DistrictCommittee {
  id: string;
  districtId: string;
  districtName?: string;
  membershipYear: number;
  districtConferenceDate: string | null;
  secretaryName: string | null;
  secretaryPhone: string | null;
  presidentName: string | null;
  presidentPhone: string | null;
  cashierName: string | null;
  cashierPhone: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UnitCommittee {
  id: string;
  municipalityId: string;
  membershipYear: number;
  secretaryName: string | null;
  secretaryPhone: string | null;
  presidentName: string | null;
  presidentPhone: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MembershipRecord {
  id: string;
  municipalityId: string;
  municipalityName?: string;
  municipalityType?: MunicipalityType;
  districtId?: string;
  districtName?: string;
  membershipYear: number;
  totalMembers: number;
  totalAmount: number;
  unitConferenceDate: string | null;
  receiptNo: string | null;
  receiptDate: string | null;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MunicipalityListItem {
  id: string;
  districtId: string;
  districtName: string;
  municipalityName: string;
  municipalityType: MunicipalityType;
  membershipYear: number;
  hasMembershipRecord: boolean;
  membershipRecordId: string | null;
  totalMembers: number;
  totalAmount: number;
  unitConferenceDate: string | null;
  districtConferenceDate: string | null;
  receiptNo: string | null;
  receiptDate: string | null;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MunicipalityDetails {
  municipality: {
    id: string;
    districtId: string;
    districtName: string;
    municipalityName: string;
    municipalityType: MunicipalityType;
    createdAt: string;
    updatedAt: string;
    associatedRecordsCount: number;
    associatedCommitteesCount: number;
  };
  district: {
    id: string;
    districtName: string;
  };
  membershipYear: number;
  membershipRecord: MembershipRecord | null;
  unitCommittee: UnitCommittee | null;
  districtCommittee: DistrictCommittee | null;
}

export interface DashboardStats {
  totalDistricts: number;
  totalMunicipalities: number;
  totalMunicipalCorporations: number;
  totalLocalBodies: number;
  totalMembers: number;
  totalAmount: number;
  membershipYear: number;
  districtId: string | null;
  availableYears: number[];
}

export interface MunicipalityTotals {
  totalMembers: number;
  totalAmount: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  totals?: MunicipalityTotals;
  membershipYear?: number;
  pagination?: PaginationMeta;
}

export interface MunicipalityFormPayload {
  districtId: string;
  municipalityName: string;
  municipalityType: MunicipalityType;
  membershipYear: number;
  totalMembers: number;
  totalAmount: number;
  unitConferenceDate?: string | null;
  receiptNo?: string | null;
  receiptDate?: string | null;
  remark?: string | null;
  secretaryName?: string | null;
  secretaryPhone?: string | null;
  presidentName?: string | null;
  presidentPhone?: string | null;
}

export interface DistrictCommitteePayload {
  membershipYear: number;
  districtConferenceDate?: string | null;
  secretaryName?: string | null;
  secretaryPhone?: string | null;
  presidentName?: string | null;
  presidentPhone?: string | null;
  cashierName?: string | null;
  cashierPhone?: string | null;
}

export interface YearHistoryItem {
  id: string;
  municipalityId: string;
  membershipYear: number;
  totalMembers: number;
  totalAmount: number;
  unitConferenceDate: string | null;
  districtConferenceDate: string | null;
  receiptNo: string | null;
  receiptDate: string | null;
  remark: string | null;
  hasUnitCommittee: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MunicipalityHistoryResponse {
  municipality: {
    id: string;
    municipalityName: string;
    municipalityType: MunicipalityType;
    districtId: string;
    districtName: string;
  };
  history: YearHistoryItem[];
  totals: MunicipalityTotals;
}

export interface BulkRecordItemPayload {
  municipalityId: string;
  totalMembers: number;
  totalAmount: number;
  unitConferenceDate?: string | null;
  receiptNo?: string | null;
  receiptDate?: string | null;
  remark?: string | null;
}
