export type PaymentGateway = {
  checkoutKeyId: string;
  createOrder(amountInPaise: number): Promise<{ orderId: string }>;
  isPaid(orderId: string): Promise<boolean>;
  refund(orderId: string): Promise<{ refundId: string }>;
  isCheckoutSignature(
    orderId: string,
    paymentId: string,
    signature: string,
  ): boolean;
};
