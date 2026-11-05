/**
 * Contract every online payment provider must follow. The rest of the app
 * talks only to this interface, so M-Pesa (or a card provider later) can be
 * added or replaced without touching checkout or order code.
 */
export type PaymentRequest = {
  orderId: string;
  orderReference: string;
  amountKes: number;
  /** Customer phone in 2547XXXXXXXX form. */
  phone: string;
};

export type InitiatedPayment = {
  /** Stored in payments.checkout_request_id to match the later callback. */
  checkoutRequestId: string;
  merchantRequestId?: string;
  /** Text to show the customer, e.g. "Check your phone to enter your M-Pesa PIN". */
  customerMessage: string;
};

export type PaymentOutcome =
  | { status: "succeeded"; checkoutRequestId: string; providerReference: string; amountKes: number; payerPhone?: string }
  | { status: "failed" | "cancelled"; checkoutRequestId: string; reason: string };

export interface PaymentProvider {
  readonly method: "mpesa" | "card";
  /** Ask the customer to pay (e.g. M-Pesa STK Push to their phone). */
  initiate(request: PaymentRequest): Promise<InitiatedPayment>;
  /**
   * Turn a provider callback into an outcome. Implementations must verify
   * the callback is genuine before trusting it.
   */
  parseCallback(payload: unknown): Promise<PaymentOutcome>;
  /** Ask the provider directly for the result, for reconciliation. */
  query(checkoutRequestId: string): Promise<PaymentOutcome | null>;
}
