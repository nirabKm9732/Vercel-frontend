import api from './authService';
import { ApiResponse } from '../types';

export interface AgoraTokenResponse {
  appId: string;
  channelName: string;
  token: string;
  uid: number;
}

export const videoService = {
  getIceServers: async (): Promise<ApiResponse<{ iceServers: any[] }>> => {
    return (await api.get('/video/ice-servers')).data;
  },
  generateRoom: async (appointmentId: string): Promise<ApiResponse<any>> => {
    return (await api.post(`/video/generate-room/${appointmentId}`)).data;
  },
  getAgoraToken: async (appointmentId: string): Promise<ApiResponse<AgoraTokenResponse>> => {
    return (await api.get(`/video/token/${appointmentId}`)).data;
  },
  startCall: async (appointmentId: string): Promise<ApiResponse<any>> => {
    return (await api.post(`/video/start/${appointmentId}`)).data;
  },
  endCall: async (appointmentId: string): Promise<ApiResponse<any>> => {
    return (await api.post(`/video/end/${appointmentId}`)).data;
  },
  getRoomDetails: async (roomId: string): Promise<ApiResponse<any>> => {
    return (await api.get(`/video/room/${roomId}`)).data;
  },
};

export default videoService;


