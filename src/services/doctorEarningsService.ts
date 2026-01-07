import api from './authService';
import { ApiResponse } from '../types';

export interface PaymentHistoryItem {
  id: string;
  patient: {
    name: string;
    email: string;
    phone: string;
  };
  appointmentDate: string;
  timeSlot: {
    startTime: string;
    endTime: string;
  };
  consultationType: 'video' | 'in_person';
  amount: number;
  advanceAmount: number;
  remainingAmount: number;
  advancePaymentStatus: 'pending' | 'paid' | 'failed';
  finalPaymentStatus: 'pending' | 'paid' | 'failed';
  paymentId?: string;
  orderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EarningsSummary {
  totalEarnings: number;
  pendingEarnings: number;
  totalAppointments: number;
  totalPending: number;
  period: string;
}

export interface MonthlyBreakdown {
  _id: {
    year: number;
    month: number;
  };
  totalEarnings: number;
  appointmentCount: number;
}

export interface EarningsStats {
  totalEarnings: number;
  totalAppointments: number;
  avgEarningPerAppointment: number;
  minEarning: number;
  maxEarning: number;
}

export interface EarningsByType {
  _id: 'video' | 'in_person';
  totalEarnings: number;
  count: number;
}

export interface DailyEarnings {
  _id: {
    year: number;
    month: number;
    day: number;
  };
  totalEarnings: number;
  appointmentCount: number;
}

export const doctorEarningsService = {
  getSummary: async (period: 'day' | 'week' | 'month' | 'year' | 'all' = 'month'): Promise<ApiResponse<{
    summary: EarningsSummary;
    monthlyBreakdown: MonthlyBreakdown[];
    recentPayments: PaymentHistoryItem[];
  }>> => {
    return (await api.get('/doctor/earnings/summary', { params: { period } })).data;
  },
  getHistory: async (params?: {
    status?: 'all' | 'paid' | 'pending';
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{
    payments: PaymentHistoryItem[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }>> => {
    return (await api.get('/doctor/earnings/history', { params })).data;
  },
  getStats: async (params?: {
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse<{
    stats: EarningsStats;
    earningsByType: EarningsByType[];
    dailyEarnings: DailyEarnings[];
  }>> => {
    return (await api.get('/doctor/earnings/stats', { params })).data;
  },
};

export default doctorEarningsService;







