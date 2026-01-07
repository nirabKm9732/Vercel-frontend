import api from './authService';
import { ApiResponse } from '../types';

export interface MedicationInput {
  medicine: string;
  dosage: string;
  frequency: 'once_daily' | 'twice_daily' | 'thrice_daily' | 'four_times_daily' | 'as_needed' | 'custom';
  customFrequency?: string;
  duration: string;
  instructions?: string;
  beforeFood?: boolean;
  afterFood?: boolean;
}

export interface LabTestInput {
  testName: string;
  testCode?: string;
  instructions?: string;
  urgent?: boolean;
}

export interface UpdatePrescriptionPayload {
  diagnosis?: string;
  medications?: MedicationInput[];
  labTests?: LabTestInput[];
  advice?: string;
  followUpRequired?: boolean;
  followUpDate?: string;
  validUntil?: string;
}

export const prescriptionService = {
  listMine: async (params?: { page?: number; limit?: number; appointment?: string }): Promise<ApiResponse<any>> => {
    return (await api.get('/prescriptions', { params })).data;
  },
  getById: async (id: string): Promise<ApiResponse<any>> => {
    return (await api.get(`/prescriptions/${id}`)).data;
  },
  download: async (id: string): Promise<ApiResponse<any>> => {
    return (await api.get(`/prescriptions/${id}/download`)).data;
  },
  update: async (id: string, data: UpdatePrescriptionPayload): Promise<ApiResponse<any>> => {
    return (await api.put(`/prescriptions/${id}`, data)).data;
  },
  uploadImage: async (id: string, file: File): Promise<ApiResponse<any>> => {
    const formData = new FormData();
    formData.append('prescription', file);
    return (await api.post(`/prescriptions/${id}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })).data;
  },
};

export default prescriptionService;


