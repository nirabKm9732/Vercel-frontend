import { create } from 'zustand';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastState {
  visible: boolean;
  message: string;
  type: ToastType;
  show: (message: string, type?: ToastType, timeoutMs?: number) => void;
  hide: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  visible: false,
  message: '',
  type: 'info',
  show: (message: string, type: ToastType = 'info', timeoutMs = 3000) => {
    set({ visible: true, message, type });
    if (timeoutMs > 0) {
      setTimeout(() => set({ visible: false }), timeoutMs);
    }
  },
  hide: () => set({ visible: false })
}));

export default useToastStore;


