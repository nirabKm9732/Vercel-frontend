import api from './authService';
import { ApiResponse } from '../types';

export const paymentService = {
  createAppointmentOrder: async (
    appointmentId: string,
    paymentType: 'advance' | 'remaining' | 'full' = 'advance'
  ): Promise<ApiResponse<{ orderId: string; amount: number; currency: string; key: string; appointmentDetails: any }>> => {
    return (
      await api.post('/payments/create-order', { appointmentId, paymentType })
    ).data;
  },

  createTestOrder: async (
    bookingId: string
  ): Promise<ApiResponse<{ orderId: string; amount: number; currency: string; key: string; bookingDetails: any }>> => {
    return (await api.post('/payments/create-order/test', { bookingId })).data;
  },

  createHospitalOrder: async (
    bookingId: string
  ): Promise<ApiResponse<{ orderId: string; amount: number; currency: string; key: string; bookingDetails: any }>> => {
    return (await api.post('/payments/create-order/hospital', { bookingId })).data;
  },

  createMedicineOrder: async (
    orderId: string
  ): Promise<ApiResponse<{ orderId: string; amount: number; currency: string; key: string; orderDetails: any }>> => {
    return (await api.post('/payments/create-order/medicine', { orderId })).data;
  },

  verifyPayment: async (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    type: 'appointment' | 'medicine' | 'test' | 'hospital';
    paymentType?: 'advance' | 'remaining' | 'full';
  }): Promise<ApiResponse<any>> => {
    return (
      await api.post('/payments/verify', payload)
    ).data;
  },
};

export default paymentService;


