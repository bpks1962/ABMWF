import axios from 'axios';
import {
  ApiResponse,
  Admin,
  BulkRecordItemPayload,
  DashboardStats,
  District,
  DistrictCommittee,
  DistrictCommitteePayload,
  MunicipalityDetails,
  MunicipalityFormPayload,
  MunicipalityHistoryResponse,
  MunicipalityListItem,
  UnitCommittee,
} from '../types';

const rawBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export const TOKEN_KEY = 'abmwf_token';
export const ADMIN_KEY = 'abmwf_admin';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      if (window.location.pathname !== '/login') {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(ADMIN_KEY);
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authService = {
  login: async (credentials: { email: string; password: string }) => {
    const res = await api.post<ApiResponse<{ token: string; admin: Admin }>>(
      '/auth/login',
      credentials
    );
    return res.data;
  },
  logout: async () => {
    const res = await api.post<ApiResponse<void>>('/auth/logout');
    return res.data;
  },
  getCurrentAdmin: async () => {
    const res = await api.get<ApiResponse<{ admin: Admin }>>('/auth/me');
    return res.data;
  },
  changePassword: async (data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword?: string;
  }) => {
    const res = await api.post<ApiResponse<void>>('/auth/change-password', data);
    return res.data;
  },
};

export interface DistrictCommitteeOverviewItem {
  districtId: string;
  districtName: string;
  membershipYear: number;
  committee: DistrictCommittee | null;
}

export const districtService = {
  getAll: async () => {
    const res = await api.get<ApiResponse<District[]>>('/districts');
    return res.data;
  },
  getAllCommittees: async (year: number) => {
    const res = await api.get<ApiResponse<DistrictCommitteeOverviewItem[]>>(
      '/districts/committees',
      { params: { year } }
    );
    return res.data;
  },
  getById: async (id: string) => {
    const res = await api.get<ApiResponse<District>>(`/districts/${id}`);
    return res.data;
  },
  getCommittee: async (districtId: string, year: number) => {
    const res = await api.get<
      ApiResponse<{
        district: District;
        membershipYear: number;
        committee: DistrictCommittee | null;
      }>
    >(`/districts/${districtId}/committee`, { params: { year } });
    return res.data;
  },
  saveCommittee: async (
    districtId: string,
    payload: DistrictCommitteePayload,
    exists: boolean
  ) => {
    if (exists) {
      const res = await api.put<ApiResponse<DistrictCommittee>>(
        `/districts/${districtId}/committee/${payload.membershipYear}`,
        payload
      );
      return res.data;
    }
    const res = await api.post<ApiResponse<DistrictCommittee>>(
      `/districts/${districtId}/committee`,
      payload
    );
    return res.data;
  },
};

export interface MunicipalityQueryParams {
  districtId?: string;
  year?: number;
  type?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const municipalityService = {
  list: async (params: MunicipalityQueryParams) => {
    const res = await api.get<ApiResponse<MunicipalityListItem[]>>('/municipalities', {
      params,
    });
    return res.data;
  },
  getById: async (id: string, year: number) => {
    const res = await api.get<ApiResponse<MunicipalityDetails>>(`/municipalities/${id}`, {
      params: { year },
    });
    return res.data;
  },
  getHistory: async (id: string) => {
    const res = await api.get<ApiResponse<MunicipalityHistoryResponse>>(
      `/municipalities/${id}/history`
    );
    return res.data;
  },
  create: async (payload: MunicipalityFormPayload) => {
    const res = await api.post<ApiResponse<any>>('/municipalities', payload);
    return res.data;
  },
  update: async (id: string, payload: MunicipalityFormPayload) => {
    const res = await api.put<ApiResponse<any>>(`/municipalities/${id}`, payload);
    return res.data;
  },
  delete: async (id: string, options: { year?: number; permanent?: boolean }) => {
    const res = await api.delete<ApiResponse<any>>(`/municipalities/${id}`, {
      params: {
        year: options.year,
        permanent: options.permanent ? 'true' : undefined,
      },
    });
    return res.data;
  },
  getUnitCommittee: async (id: string, year: number) => {
    const res = await api.get<
      ApiResponse<{
        municipalityId: string;
        membershipYear: number;
        committee: UnitCommittee | null;
      }>
    >(`/municipalities/${id}/committee`, { params: { year } });
    return res.data;
  },
};

export const recordService = {
  bulkUpsert: async (membershipYear: number, records: BulkRecordItemPayload[]) => {
    const res = await api.post<
      ApiResponse<{ membershipYear: number; savedCount: number }>
    >('/records/bulk', { membershipYear, records });
    return res.data;
  },
};

export const dashboardService = {
  getStats: async (params?: { districtId?: string; year?: number }) => {
    const res = await api.get<ApiResponse<DashboardStats>>('/dashboard/stats', {
      params,
    });
    return res.data;
  },
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const exportService = {
  downloadExcel: async (
    params: MunicipalityQueryParams & { report?: 'summary' | 'committee' }
  ) => {
    const res = await api.get('/export/excel', {
      params,
      responseType: 'blob',
    });
    const year = params.year || new Date().getFullYear();
    const prefix =
      params.report === 'committee'
        ? 'ABMWF_Committee_Contacts'
        : 'ABMWF_Municipalities';
    downloadBlob(res.data, `${prefix}_${year}.xlsx`);
  },
  downloadPdf: async (
    params: MunicipalityQueryParams & { report?: 'summary' | 'committee' }
  ) => {
    const res = await api.get('/export/pdf', {
      params,
      responseType: 'blob',
    });
    const year = params.year || new Date().getFullYear();
    const prefix =
      params.report === 'committee'
        ? 'ABMWF_Committee_Contacts'
        : 'ABMWF_Municipalities';
    downloadBlob(res.data, `${prefix}_${year}.pdf`);
  },
};
