import api from './authService';
import { ApiResponse } from '../types';

export interface Medicine {
  _id: string;
  name: string;
  genericName?: string;
  manufacturer?: string;
  category?: string;
  price: {
    mrp: number;
    sellingPrice: number;
    discount: number;
  };
  inventory: {
    stock: number;
    lowStockThreshold: number;
  };
  images: string[];
  prescriptionRequired: boolean;
  avgRating: number;
  totalReviews: number;
  tags: string[];
  strength?: {
    value: number;
    unit: string;
  };
  dosageForm?: string;
  description?: string;
}

export interface CartItem {
  medicineId: string;
  quantity: number;
  prescriptionImageUrl?: string;
  prescriptionImagePublicId?: string;
}

export interface DeliveryAddress {
  name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  landmark?: string;
}

export interface CreateOrderPayload {
  items: CartItem[];
  deliveryAddress: DeliveryAddress;
  paymentMethod?: 'online' | 'cod';
  prescriptionId?: string;
  prescriptionImageUrl?: string;
  prescriptionImagePublicId?: string;
  notes?: string;
}

export interface MedicineOrder {
  _id: string;
  orderNumber: string;
  patient: any;
  items: Array<{
    medicine: Medicine;
    quantity: number;
    priceAtTime: number;
    subtotal: number;
  }>;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  deliveryAddress: DeliveryAddress;
  payment: {
    method: 'online' | 'cod';
    status: 'pending' | 'paid' | 'failed';
    amount: number;
  };
  pricing: {
    subtotal: number;
    deliveryFee: number;
    discount: number;
    tax: number;
    total: number;
  };
  createdAt: string;
  updatedAt: string;
}

export const medicineService = {
  search: async (query: string, limit: number = 20): Promise<ApiResponse<{ medicines: Medicine[] }>> => {
    return (await api.get('/medicines', { params: { search: query, limit } })).data;
  },
  getAll: async (params?: { 
    search?: string; 
    category?: string; 
    page?: number; 
    limit?: number;
    minPrice?: number;
    maxPrice?: number;
    prescriptionRequired?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<ApiResponse<{ medicines: Medicine[]; pagination: any }>> => {
    return (await api.get('/medicines', { params })).data;
  },
  getById: async (id: string): Promise<ApiResponse<{ medicine: Medicine }>> => {
    return (await api.get(`/medicines/${id}`)).data;
  },
  getCategories: async (): Promise<ApiResponse<{ categories: string[] }>> => {
    return (await api.get('/medicines/categories')).data;
  },
  createOrder: async (payload: CreateOrderPayload): Promise<ApiResponse<{ order: MedicineOrder }>> => {
    try {
      const response = await api.post('/medicines/orders', payload);
      return response.data;
    } catch (error: any) {
      console.error('MedicineService createOrder error:', error);
      // Re-throw to let the calling code handle it
      throw error;
    }
  },
  getMyOrders: async (params?: { status?: string; page?: number; limit?: number }): Promise<ApiResponse<{ orders: MedicineOrder[]; pagination: any }>> => {
    return (await api.get('/medicines/orders/my-orders', { params })).data;
  },
  getOrderById: async (id: string): Promise<ApiResponse<{ order: MedicineOrder }>> => {
    return (await api.get(`/medicines/orders/${id}`)).data;
  },
  cancelOrder: async (id: string, reason?: string): Promise<ApiResponse<{ order: MedicineOrder }>> => {
    return (await api.put(`/medicines/orders/${id}/cancel`, { reason })).data;
  },
  uploadPrescription: async (file: File): Promise<ApiResponse<{ prescriptionUrl: string; publicId: string }>> => {
    const formData = new FormData();
    formData.append('prescription', file);
    return (await api.post('/files/upload/medicine-order-prescription', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })).data;
  },
  // Admin/Pharmacy
  getAllOrdersAdmin: async (params?: { status?: string; patient?: string; page?: number; limit?: number; sort?: string }): Promise<ApiResponse<{ orders: MedicineOrder[]; pagination: any }>> => {
    return (await api.get('/medicines/orders', { params })).data;
  },
  updateOrderStatus: async (id: string, payload: { status: MedicineOrder['status']; trackingNumber?: string; carrier?: string; notes?: string }): Promise<ApiResponse<{ order: MedicineOrder }>> => {
    return (await api.put(`/medicines/orders/${id}/status`, payload)).data;
  },
  markOrderDelivered: async (id: string): Promise<ApiResponse<{ order: MedicineOrder }>> => {
    return (await api.put(`/medicines/orders/${id}/deliver`)).data;
  },
};

export default medicineService;

