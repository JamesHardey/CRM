import { create } from 'zustand';

export interface ProductStoreState {
  // Step 1: Base Info
  name: string;
  description: string;
  imageUri: string | null;

  // Step 2: Configuration
  productType: string;
  price: string;
  sizes: string[];
  colors: string[];
  designs: string[];
  fabric: string;

  // Step 3: Status
  status: string;

  // Setters
  updateField: <K extends keyof ProductStoreState>(key: K, value: ProductStoreState[K]) => void;
  setBaseInfo: (name: string, description: string, imageUri: string | null) => void;
  setConfiguration: (productType: string, price: string, sizes: string[], colors: string[], designs: string[], fabric: string) => void;
  setStatus: (status: string) => void;
  reset: () => void;
}

const initialState = {
  name: '',
  description: '',
  imageUri: null,
  productType: 'Ready-to-wear',
  price: '',
  sizes: [],
  colors: [],
  designs: [],
  fabric: '',
  status: 'Live',
};

export const useProductStore = create<ProductStoreState>((set) => ({
  ...initialState,
  
  updateField: (key, value) => set((state) => ({ ...state, [key]: value })),
  setBaseInfo: (name, description, imageUri) => set({ name, description, imageUri }),
  setConfiguration: (productType, price, sizes, colors, designs, fabric) => set({ productType, price, sizes, colors, designs, fabric }),
  setStatus: (status) => set({ status }),
  
  reset: () => set(initialState),
}));
