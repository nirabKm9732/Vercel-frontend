import api from './authService';
import { ApiResponse } from '../types';
import { MedicationInput, LabTestInput } from './prescriptionService';

export interface PrescriptionTemplate {
  _id: string;
  doctor: string;
  name: string;
  description?: string;
  diagnosis: string;
  medications: MedicationInput[];
  labTests: LabTestInput[];
  advice: string;
  followUpRequired: boolean;
  defaultFollowUpDays: number;
  category: 'general' | 'cardiology' | 'diabetes' | 'hypertension' | 'respiratory' | 'gastroenterology' | 'orthopedics' | 'pediatrics' | 'gynecology' | 'dermatology' | 'other';
  isActive: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTemplatePayload {
  name: string;
  description?: string;
  diagnosis: string;
  medications?: MedicationInput[];
  labTests?: LabTestInput[];
  advice: string;
  followUpRequired?: boolean;
  defaultFollowUpDays?: number;
  category?: string;
}

export interface UpdateTemplatePayload extends Partial<CreateTemplatePayload> {}

export const templateService = {
  getAll: async (params?: { category?: string; search?: string }): Promise<ApiResponse<{ templates: PrescriptionTemplate[] }>> => {
    return (await api.get('/prescription-templates', { params })).data;
  },
  getById: async (id: string): Promise<ApiResponse<{ template: PrescriptionTemplate }>> => {
    return (await api.get(`/prescription-templates/${id}`)).data;
  },
  create: async (data: CreateTemplatePayload): Promise<ApiResponse<{ template: PrescriptionTemplate }>> => {
    return (await api.post('/prescription-templates', data)).data;
  },
  update: async (id: string, data: UpdateTemplatePayload): Promise<ApiResponse<{ template: PrescriptionTemplate }>> => {
    return (await api.put(`/prescription-templates/${id}`, data)).data;
  },
  delete: async (id: string): Promise<ApiResponse<void>> => {
    return (await api.delete(`/prescription-templates/${id}`)).data;
  },
};

export default templateService;







