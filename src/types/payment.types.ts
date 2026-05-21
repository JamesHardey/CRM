export type PaymentStatusValue =
  | "no_payment"
  | "partially_paid"
  | "fully_paid";

export interface OrderPaymentItem {
  id: string;
  orderId: string;
  amount: number;
  status: PaymentStatusValue;
  statusLabel: string;
  paymentDate: string;
  createdAt?: string;
  updatedAt?: string;
}
