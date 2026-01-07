import api from './authService';
import { ApiResponse } from '../types';

export interface TimeSlot {
  startTime: string;
  endTime: string;
}

export interface CreateAppointmentPayload {
  doctorId: string;
  appointmentDate: string;
  timeSlot: TimeSlot;
  symptoms: string;
  urgency?: 'low' | 'medium' | 'high' | 'emergency';
  consultationType?: 'video' | 'in_person';
}

export const appointmentService = {
  getDoctorAvailability: async (
    doctorId: string,
    dateISO: string
  ): Promise<ApiResponse<{ availableSlots: TimeSlot[]; debug?: { requestedDay: string; availableDays: string[]; doctorId: string; doctorName: string } }>> => {
    return (
      await api.get(`/appointments/doctors/${doctorId}/availability`, { params: { date: dateISO } })
    ).data;
  },

  create: async (payload: CreateAppointmentPayload): Promise<ApiResponse<{ appointment: any }>> => {
    return (await api.post('/appointments', payload)).data;
  },

  getMine: async (params?: { status?: string; page?: number; limit?: number }): Promise<ApiResponse<any>> => {
    return (await api.get('/appointments', { params })).data;
  },

  getById: async (id: string): Promise<ApiResponse<{ appointment: any }>> => {
    return (await api.get(`/appointments/${id}`)).data;
  },

  updateStatus: async (
    id: string,
    status: 'confirmed' | 'completed' | 'cancelled' | 'no_show',
    cancelReason?: string
  ): Promise<ApiResponse<{ appointment: any }>> => {
    return (await api.put(`/appointments/${id}/status`, { status, cancelReason })).data;
  },

  payAdvance: async (
    id: string,
    payload?: { paymentId?: string; orderId?: string }
  ): Promise<ApiResponse<{ appointment: any }>> => {
    return (await api.put(`/appointments/${id}/pay-advance`, payload || {})).data;
  },

  addFeedback: async (
    id: string,
    payload: { rating: number; comment?: string }
  ): Promise<ApiResponse<{ appointment: any }>> => {
    return (await api.post(`/appointments/${id}/feedback`, payload)).data;
  },
};

export default appointmentService;


