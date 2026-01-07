import api from './authService';
import { ApiResponse } from '../types';

export const insuranceService = {
  listPlans: async (params?: any): Promise<ApiResponse<any>> => {
    return (await api.get('/insurance/plans', { params })).data;
  },
  getPlan: async (id: string): Promise<ApiResponse<any>> => {
    return (await api.get(`/insurance/plans/${id}`)).data;
  },
  purchase: async (payload: { planId: string; paymentFrequency?: 'monthly'|'quarterly'|'annual' }): Promise<ApiResponse<any>> => {
    return (await api.post('/insurance/purchase', payload)).data;
  },
  myPolicies: async (): Promise<ApiResponse<any>> => {
    return (await api.get('/insurance/policies')).data;
  },
  fileClaim: async (payload: any): Promise<ApiResponse<any>> => {
    return (await api.post('/insurance/claims', payload)).data;
  },
  listClaims: async (params?: any): Promise<ApiResponse<any>> => {
    return (await api.get('/insurance/claims', { params })).data;
  },
  eligibility: async (params: any): Promise<ApiResponse<any>> => {
    return (await api.get('/insurance/eligibility', { params })).data;
  },
};

export default insuranceService;


