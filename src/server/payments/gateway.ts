export type PaymentGateway = {
  createOrder(amountInPaise: number): Promise<{ orderId: string }>;
  isPaid(orderId: string): Promise<boolean>;
};
