import api from './authService';
import { ApiResponse } from '../types';

export interface FamilyMember {
  _id: string;
  patient: string;
  firstName: string;
  lastName: string;
  relationship: 'spouse' | 'child' | 'parent' | 'sibling' | 'other';
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  phone?: string;
  email?: string;
  bloodGroup?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'Unknown';
  allergies?: string[];
  medicalHistory?: string[];
  emergencyContact: boolean;
  profileImage?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFamilyMemberPayload {
  firstName: string;
  lastName: string;
  relationship: string;
  dateOfBirth: string;
  gender: string;
  phone?: string;
  email?: string;
  bloodGroup?: string;
  allergies?: string[];
  medicalHistory?: string[];
  emergencyContact?: boolean;
}

export const familyMemberService = {
  getAll: async (): Promise<ApiResponse<{ familyMembers: FamilyMember[] }>> => {
    return (await api.get('/family-members')).data;
  },
  getById: async (id: string): Promise<ApiResponse<{ familyMember: FamilyMember }>> => {
    return (await api.get(`/family-members/${id}`)).data;
  },
  create: async (data: CreateFamilyMemberPayload): Promise<ApiResponse<{ familyMember: FamilyMember }>> => {
    return (await api.post('/family-members', data)).data;
  },
  update: async (id: string, data: Partial<CreateFamilyMemberPayload>): Promise<ApiResponse<{ familyMember: FamilyMember }>> => {
    return (await api.put(`/family-members/${id}`, data)).data;
  },
  delete: async (id: string): Promise<ApiResponse<void>> => {
    return (await api.delete(`/family-members/${id}`)).data;
  },
};

export default familyMemberService;







