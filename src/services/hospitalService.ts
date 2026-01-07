import api from './authService';
import { ApiResponse } from '../types';

export const hospitalService = {
  list: async (params?: any): Promise<ApiResponse<any>> => {
    return (await api.get('/hospitals', { params })).data;
  },
  getById: async (id: string): Promise<ApiResponse<any>> => {
    return (await api.get(`/hospitals/${id}`)).data;
  },
  createAdmission: async (payload: any): Promise<ApiResponse<any>> => {
    return (await api.post('/hospitals/admission-request', payload)).data;
  },
  myBookings: async (params?: any): Promise<ApiResponse<any>> => {
    return (await api.get('/hospitals/bookings/my-bookings', { params })).data;
  },
  getDashboard: async (): Promise<ApiResponse<any>> => {
    return (await api.get('/hospitals/dashboard/statistics')).data;
  },
};

export default hospitalService;


