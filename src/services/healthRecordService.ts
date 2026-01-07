import api from './authService';
import { ApiResponse } from '../types';

export interface HealthRecord {
  _id: string;
  patient: string;
  type: 'checkup' | 'test_result' | 'vaccination' | 'surgery' | 'medication' | 'allergy' | 'other';
  title: string;
  date: string;
  doctor?: string;
  doctorId?: {
    _id: string;
    firstName: string;
    lastName: string;
    specialization?: string;
  };
  description: string;
  attachments?: Array<{
    url: string;
    fileName: string;
    fileType: string;
    uploadedAt: string;
  }>;
  notes?: string;
  tags?: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateHealthRecordPayload {
  type: string;
  title: string;
  date?: string;
  doctor?: string;
  doctorId?: string;
  description: string;
  notes?: string;
  tags?: string[];
}

export const healthRecordService = {
  getAll: async (params?: { type?: string; search?: string }): Promise<ApiResponse<{ records: HealthRecord[] }>> => {
    return (await api.get('/health-records', { params })).data;
  },
  getById: async (id: string): Promise<ApiResponse<{ record: HealthRecord }>> => {
    return (await api.get(`/health-records/${id}`)).data;
  },
  create: async (data: CreateHealthRecordPayload): Promise<ApiResponse<{ record: HealthRecord }>> => {
    return (await api.post('/health-records', data)).data;
  },
  update: async (id: string, data: Partial<CreateHealthRecordPayload>): Promise<ApiResponse<{ record: HealthRecord }>> => {
    return (await api.put(`/health-records/${id}`, data)).data;
  },
  delete: async (id: string): Promise<ApiResponse<void>> => {
    return (await api.delete(`/health-records/${id}`)).data;
  },
  uploadAttachment: async (id: string, file: File): Promise<ApiResponse<{ record: HealthRecord }>> => {
    const formData = new FormData();
    formData.append('file', file);
    return (await api.post(`/health-records/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })).data;
  },
};

export default healthRecordService;







