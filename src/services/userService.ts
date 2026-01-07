import api from './authService';
import { ApiResponse, User, Address } from '../types';

export interface DoctorFilter {
  specialization?: string;
  location?: string;
  minFee?: number;
  maxFee?: number;
  rating?: number;
  page?: number;
  limit?: number;
}

interface AvailabilitySlotPayload {
  startTime: string;
  endTime: string;
  isAvailable?: boolean;
}

interface WeeklyAvailabilityPayload {
  day: string;
  timeSlots: AvailabilitySlotPayload[];
}

interface DateAvailabilityPayload {
  date: string;
  timeSlots: AvailabilitySlotPayload[];
}

interface UpdateAvailabilityPayload {
  weekly: WeeklyAvailabilityPayload[];
  dates: DateAvailabilityPayload[];
}

export interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  address?: Address;
  // Doctor-specific fields
  specialization?: string;
  qualification?: string;
  experience?: number;
  consultationFee?: number;
  // Hospital-specific fields
  hospitalName?: string;
  hospitalType?: 'general' | 'specialty' | 'emergency' | 'multispecialty';
  departments?: string[];
  totalBeds?: number;
  availableBeds?: number;
  // Lab Assistant-specific fields
  labName?: string;
  certifications?: string[];
}

export const userService = {
  getDoctors: async (filters: DoctorFilter = {}): Promise<ApiResponse<{ doctors: User[]; pagination: any }>> => {
    const params: any = { ...filters };
    return (await api.get('/users/doctors', { params })).data;
  },

  getDoctorById: async (id: string): Promise<ApiResponse<{ doctor: User }>> => {
    return (await api.get(`/users/doctors/${id}`)).data;
  },

  updateAvailability: async (availability: UpdateAvailabilityPayload): Promise<ApiResponse<{ doctor: User }>> => {
    return (await api.put('/users/availability', { availability })).data;
  },

  updateProfile: async (data: UpdateProfilePayload): Promise<ApiResponse<{ user: User }>> => {
    return (await api.put('/users/profile', data)).data;
  },

  uploadProfileImage: async (file: File): Promise<ApiResponse<{ url: string; userId: string }>> => {
    const formData = new FormData();
    formData.append('profileImage', file);
    return (await api.post('/files/upload/profile-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })).data;
  },
};

export default userService;


