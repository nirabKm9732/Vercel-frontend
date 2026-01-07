import api from './authService';
import { ApiResponse } from '../types';

export const testService = {
  listPackages: async (params?: any): Promise<ApiResponse<any>> => {
    return (await api.get('/tests', { params })).data;
  },
  getPackage: async (id: string): Promise<ApiResponse<any>> => {
    return (await api.get(`/tests/${id}`)).data;
  },
  book: async (payload: any): Promise<ApiResponse<any>> => {
    return (await api.post('/tests/bookings', payload)).data;
  },
  myBookings: async (params?: any): Promise<ApiResponse<any>> => {
    return (await api.get('/tests/bookings/my-bookings', { params })).data;
  },
  cancelBooking: async (bookingId: string, reason?: string): Promise<ApiResponse<any>> => {
    return (await api.put(`/tests/bookings/${bookingId}/cancel`, { reason })).data;
  },
};

export default testService;


