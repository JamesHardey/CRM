import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const secureStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return localStorage.getItem(name);
    }
    return await SecureStore.getItemAsync(name);
  },
  setItem: async (name: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.setItem(name, value);
    } else {
      await SecureStore.setItemAsync(name, value);
    }
  },
  removeItem: async (name: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.removeItem(name);
    } else {
      await SecureStore.deleteItemAsync(name);
    }
  },
};

export type CostItem = {
    id: string;
    name: string;
    cost: number;
    quantity: number;
    category: string;
    unit: string;
};

export type Calculation = {
    id: string;
    name: string;
    items: CostItem[];
    workmanship: number;
    profit: number;
    shipping: number;
    vatRate: number;
    totalMaterialCost: number;
    overallCost: number;
    totalWithVAT: number;
    currency: string;
    createdAt: string;
    updatedAt: string;
};

interface CostCalculatorState {
    // Current calculation in progress
    currentCalculation: {
        id: string;
        name: string;
        items: CostItem[];
        workmanship: number;
        profit: number;
        shipping: number;
        vatRate: number;
        currency: string;
    };
    
    // Saved calculations list
    savedCalculations: Calculation[];

    // Actions
    resetCurrent: () => void;
    loadCalculation: (id: string) => void;
    setName: (name: string) => void;
    addItem: (item: Omit<CostItem, 'id'>) => void;
    updateItem: (id: string, updates: Partial<CostItem>) => void;
    removeItem: (id: string) => void;
    setWorkmanship: (val: number) => void;
    setProfit: (val: number) => void;
    setShipping: (val: number) => void;
    setVATRate: (val: number) => void;
    
    saveCalculation: () => string; // Returns the ID
    deleteCalculation: (id: string) => void;
    getCalculation: (id: string) => Calculation | undefined;
}

const initialCurrent = {
    id: '',
    name: '',
    items: [],
    workmanship: 0,
    profit: 0,
    shipping: 0,
    vatRate: 7.5,
    currency: 'NGN',
};

export const useCostCalculatorStore = create<CostCalculatorState>()(
    persist(
        (set, get) => ({
            currentCalculation: { ...initialCurrent },
            savedCalculations: [],

            resetCurrent: () => set({ currentCalculation: { ...initialCurrent, id: Math.random().toString(36).substring(7) } }),
            
            loadCalculation: (id) => {
                const calc = get().savedCalculations.find(c => c.id === id);
                if (calc) {
                    set({
                        currentCalculation: {
                            id: calc.id,
                            name: calc.name,
                            items: calc.items,
                            workmanship: calc.workmanship,
                            profit: calc.profit,
                            shipping: calc.shipping,
                            vatRate: calc.vatRate,
                            currency: calc.currency,
                        }
                    });
                }
            },

            setName: (name: string) => set((state) => ({
                currentCalculation: { ...state.currentCalculation, name }
            })),

            addItem: (item) => set((state) => ({
                currentCalculation: {
                    ...state.currentCalculation,
                    items: [...state.currentCalculation.items, { ...item, id: Math.random().toString(36).substring(7) }]
                }
            })),

            updateItem: (id, updates) => set((state) => ({
                currentCalculation: {
                    ...state.currentCalculation,
                    items: state.currentCalculation.items.map(i => i.id === id ? { ...i, ...updates } : i)
                }
            })),

            removeItem: (id) => set((state) => ({
                currentCalculation: {
                    ...state.currentCalculation,
                    items: state.currentCalculation.items.filter(i => i.id !== id)
                }
            })),

            setWorkmanship: (workmanship) => set((state) => ({
                currentCalculation: { ...state.currentCalculation, workmanship }
            })),

            setProfit: (profit) => set((state) => ({
                currentCalculation: { ...state.currentCalculation, profit }
            })),

            setShipping: (shipping) => set((state) => ({
                currentCalculation: { ...state.currentCalculation, shipping }
            })),

            setVATRate: (vatRate) => set((state) => ({
                currentCalculation: { ...state.currentCalculation, vatRate }
            })),

            saveCalculation: () => {
                const { currentCalculation, savedCalculations } = get();
                const totalMaterialCost = currentCalculation.items.reduce((acc, item) => acc + (item.cost * item.quantity), 0);
                const overallCost = totalMaterialCost + currentCalculation.workmanship + currentCalculation.profit + currentCalculation.shipping;
                const totalWithVAT = overallCost * (1 + currentCalculation.vatRate / 100);

                const existingCalc = savedCalculations.find(c => c.id === currentCalculation.id);

                const newCalculation: Calculation = {
                    ...currentCalculation,
                    id: currentCalculation.id || Math.random().toString(36).substring(7),
                    totalMaterialCost,
                    overallCost,
                    totalWithVAT,
                    createdAt: existingCalc ? existingCalc.createdAt : new Date().toLocaleDateString('en-GB'),
                    updatedAt: new Date().toLocaleDateString('en-GB'),
                };

                // Update existing if ID matches, else add new
                const existingIndex = savedCalculations.findIndex(c => c.id === newCalculation.id);
                let newSaved = [];
                if (existingIndex > -1) {
                    newSaved = [...savedCalculations];
                    newSaved[existingIndex] = newCalculation;
                } else {
                    newSaved = [newCalculation, ...savedCalculations];
                }

                set({ savedCalculations: newSaved });
                return newCalculation.id;
            },

            deleteCalculation: (id) => set((state) => ({
                savedCalculations: state.savedCalculations.filter(c => c.id !== id)
            })),

            getCalculation: (id) => get().savedCalculations.find(c => c.id === id),
        }),
        {
            name: 'cost-calculator-storage',
            storage: createJSONStorage(() => secureStorage),
        }
    )
);

