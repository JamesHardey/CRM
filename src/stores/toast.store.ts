import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastOptions {
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastState {
  visible: boolean;
  message: string;
  type: ToastType;
  duration: number;
  activeModalCount: number;
  showToast: (options: ToastOptions) => void;
  hideToast: () => void;
  registerModal: () => void;
  unregisterModal: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  visible: false,
  message: '',
  type: 'info',
  duration: 3000,
  activeModalCount: 0,
  showToast: ({ message, type, duration = 3000 }) => {
    set({
      visible: true,
      message,
      type,
      duration,
    });
  },
  hideToast: () => {
    set({ visible: false });
  },
  registerModal: () => {
    set((state) => ({ activeModalCount: state.activeModalCount + 1 }));
  },
  unregisterModal: () => {
    set((state) => ({ activeModalCount: Math.max(0, state.activeModalCount - 1) }));
  },
}));
