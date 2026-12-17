export type PaymentGateway = {
  checkoutKeyId: string;
  createOrder(amountInPaise: number): Promise<{ orderId: string }>;
  isPaid(orderId: string): Promise<boolean>;
  isCheckoutSignature(
    orderId: string,
    paymentId: string,
    signature: string,
  ): boolean;
};
