import { create } from 'zustand';
import {
    CustomerItem,
} from '../types/customer.types';
import {
    OrderSourceValue,
} from '../types/order.types';
import {
    PaymentStatusValue,
} from '../types/payment.types';

export interface OrderProduct {
    id?: string;
    productId?: string;
    name: string;
    category?: string;
    quantity: number;
    price: number | string;
    currency?: string;
    selectionKey?: string;
    fabricName?: string;
    fabricPrice?: number;
}

export interface OrderMaterialUsage {
    materialId: string;
    name: string;
    unit: string;
    stock: number;
    quantityUsed: number;
}

export interface OrderPosOption {
    id: OrderSourceValue;
    name: string;
    icon: string;
    color: string;
}

interface OrderStore {
    customer: CustomerItem | null;
    measurementType: 'saved' | 'new' | null;
    selectedMeasurementId: string | null;
    measurements: Record<string, string>;
    products: OrderProduct[];
    materials: OrderMaterialUsage[];
    subtotal: number;
    shipping: number;
    vat: number;
    vatRate: number;
    total: number;
    
    orderDate: Date | string | null;
    deliveryDate: Date | string | null;
    pos: OrderPosOption | null;
    orderSourceCustom: string;
    paymentStatus: PaymentStatusValue;
    partialAmount: number;
    currency: string;

    setCustomer: (customer: CustomerItem) => void;
    setMeasurementType: (type: 'saved' | 'new') => void;
    setSelectedMeasurement: (payload: { id: string | null; measurements: Record<string, string> }) => void;
    setProducts: (products: OrderProduct[]) => void;
    setMaterials: (materials: OrderMaterialUsage[]) => void;
    setPricing: (subtotal: number, shipping: number, vat: number, vatRate: number, total: number) => void;
    measurementUnit: 'inch' | 'cm';
    setMeasurementUnit: (unit: 'inch' | 'cm') => void;
    setTimeline: (orderDate: Date | string, deliveryDate: Date | string, pos: OrderPosOption, orderSourceCustom?: string) => void;
    setPayment: (status: PaymentStatusValue, partialAmount?: number) => void;
    setCurrency: (currency: string) => void;
    reset: () => void;
}

const defaultPos: OrderPosOption = {
    id: 'whatsapp',
    name: 'WhatsApp',
    icon: 'logo-whatsapp',
    color: '#25D366',
};

export const useOrderStore = create<OrderStore>((set) => ({
    customer: null,
    measurementType: null,
    selectedMeasurementId: null,
    measurements: {},
    products: [],
    materials: [],
    subtotal: 0,
    shipping: 0,
    vat: 0,
    vatRate: 0,
    total: 0,
    orderDate: new Date().toISOString(),
    deliveryDate: null,
    pos: defaultPos,
    orderSourceCustom: '',
    paymentStatus: 'no_payment',
    partialAmount: 0,
    currency: '',
    measurementUnit: 'inch',

    setCustomer: (customer) => set({ customer }),
    setMeasurementType: (type) => set({ measurementType: type }),
    setSelectedMeasurement: ({ id, measurements }) =>
        set({ selectedMeasurementId: id, measurements }),
    setProducts: (products) => set({ products }),
    setMaterials: (materials) => set({ materials }),
    setPricing: (subtotal, shipping, vat, vatRate, total) => set({ subtotal, shipping, vat, vatRate, total }),
    setMeasurementUnit: (measurementUnit) => set({ measurementUnit }),
    setTimeline: (orderDate, deliveryDate, pos, orderSourceCustom = '') => set({ orderDate, deliveryDate, pos, orderSourceCustom }),
    setPayment: (status, partialAmount) => set({ paymentStatus: status, partialAmount: partialAmount || 0 }),
    setCurrency: (currency) => set({ currency }),
    
    reset: () => set({
        customer: null,
        measurementType: null,
        selectedMeasurementId: null,
        measurements: {},
        products: [],
        materials: [],
        subtotal: 0,
        shipping: 0,
        vat: 0,
        vatRate: 0,
        total: 0,
        orderDate: new Date().toISOString(),
        deliveryDate: null,
        pos: defaultPos,
        orderSourceCustom: '',
        paymentStatus: 'no_payment',
        partialAmount: 0,
        currency: '',
        measurementUnit: 'inch',
    })
}));
