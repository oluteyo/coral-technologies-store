import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { products } from "./catalog";
import { customerUsers } from "./customer-accounts";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

// ---------------------------------------------------------------------------
// Customers – guests identified by phone number (no accounts needed).
// ---------------------------------------------------------------------------
export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fullName: text("full_name").notNull(),
    /** Normalised to international digits, e.g. 254714596891. */
    phone: text("phone").notNull().unique(),
    email: text("email"),
    ...timestamps,
  },
  (t) => [check("customers_phone_format", sql`${t.phone} ~ '^254[17][0-9]{8}$'`)],
);

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
export const orderStatus = pgEnum("order_status", [
  "pending", // placed on the website, not yet confirmed by staff
  "confirmed", // staff confirmed availability and total with the customer
  "processing", // being prepared
  "shipped", // out for delivery / ready for collection
  "completed", // delivered or collected
  "cancelled",
]);

export const paymentStatus = pgEnum("payment_status", [
  "unpaid",
  "pending", // e.g. M-Pesa prompt sent, awaiting result
  "paid",
  "partially_paid",
  "refunded",
  "failed",
]);

export const fulfilmentMethod = pgEnum("fulfilment_method", ["delivery", "collection"]);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Customer-facing reference, e.g. CT-7KQ2PX. */
    reference: text("reference").notNull().unique(),
    /**
     * SHA-256 of the secret in the customer's confirmation link. Only the
     * hash is stored, so a database leak can't be used to open orders.
     */
    accessTokenHash: text("access_token_hash").notNull().unique(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    /**
     * The signed-in shopper who placed it, if any. Order history is found
     * through this link only, never by matching phone numbers.
     */
    accountId: uuid("account_id").references(() => customerUsers.id, { onDelete: "set null" }),

    // Snapshot of the details given at checkout.
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    customerEmail: text("customer_email"),
    fulfilmentMethod: fulfilmentMethod("fulfilment_method").notNull(),
    deliveryLocation: text("delivery_location"),
    instructions: text("instructions"),

    // Whole KES, calculated by the database from current product prices.
    subtotalKes: integer("subtotal_kes").notNull(),
    deliveryFeeKes: integer("delivery_fee_kes").notNull(),
    totalKes: integer("total_kes").notNull(),

    status: orderStatus("status").notNull().default("pending"),
    paymentStatus: paymentStatus("payment_status").notNull().default("unpaid"),
    /** Staff-only notes (Stage 5). */
    staffNotes: text("staff_notes"),
    /** Salted hash of the buyer's IP, used only for rate limiting. */
    clientIpHash: text("client_ip_hash"),

    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check("orders_reference_format", sql`${t.reference} ~ '^CT-[2-9A-HJ-NP-Z]{6}$'`),
    check("orders_amounts_non_negative", sql`${t.subtotalKes} > 0 AND ${t.deliveryFeeKes} >= 0`),
    check("orders_total_matches", sql`${t.totalKes} = ${t.subtotalKes} + ${t.deliveryFeeKes}`),
    check(
      "orders_delivery_needs_location",
      sql`${t.fulfilmentMethod} = 'collection' OR length(trim(coalesce(${t.deliveryLocation}, ''))) > 0`,
    ),
    check("orders_collection_free", sql`${t.fulfilmentMethod} = 'delivery' OR ${t.deliveryFeeKes} = 0`),
    index("orders_status_created_idx").on(t.status, t.createdAt),
    index("orders_customer_idx").on(t.customerId),
    index("orders_account_created_idx").on(t.accountId, t.createdAt),
    index("orders_phone_created_idx").on(t.customerPhone, t.createdAt),
    index("orders_ip_created_idx").on(t.clientIpHash, t.createdAt),
  ],
);

// ---------------------------------------------------------------------------
// Order items – product name and price are copied, so later price changes
// never alter an order that was already placed.
// ---------------------------------------------------------------------------
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    productName: text("product_name").notNull(),
    productSlug: text("product_slug").notNull(),
    unitPriceKes: integer("unit_price_kes").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalKes: integer("line_total_kes").notNull(),
    position: integer("position").notNull(),
  },
  (t) => [
    check("order_items_quantity_range", sql`${t.quantity} BETWEEN 1 AND 10`),
    check("order_items_price_positive", sql`${t.unitPriceKes} > 0`),
    check("order_items_line_total", sql`${t.lineTotalKes} = ${t.unitPriceKes} * ${t.quantity}`),
    uniqueIndex("order_items_position_uq").on(t.orderId, t.position),
    index("order_items_product_idx").on(t.productId),
  ],
);

// ---------------------------------------------------------------------------
// Payments – ready for M-Pesa (Daraja STK Push) and manual records.
// Online payment stays disabled until real credentials are configured.
// ---------------------------------------------------------------------------
export const paymentMethod = pgEnum("payment_method", ["mpesa", "cash", "bank_transfer", "card", "other"]);

export const paymentRecordStatus = pgEnum("payment_record_status", [
  "initiated", // request sent (e.g. STK Push), waiting for the customer
  "succeeded",
  "failed",
  "cancelled",
  "reversed",
]);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    method: paymentMethod("method").notNull(),
    status: paymentRecordStatus("status").notNull().default("initiated"),
    amountKes: integer("amount_kes").notNull(),
    /** Phone that paid (M-Pesa), normalised like customers.phone. */
    payerPhone: text("payer_phone"),
    /** Receipt from the provider, e.g. M-Pesa transaction code. */
    providerReference: text("provider_reference"),
    /** Daraja STK Push identifiers, used to match callbacks to payments. */
    merchantRequestId: text("merchant_request_id"),
    checkoutRequestId: text("checkout_request_id"),
    /** Provider's raw callback, kept for reconciliation and disputes. */
    rawCallback: jsonb("raw_callback"),
    failureReason: text("failure_reason"),
    /** Who recorded a manual payment (Stage 5 admin). */
    recordedBy: text("recorded_by"),
    ...timestamps,
  },
  (t) => [
    check("payments_amount_positive", sql`${t.amountKes} > 0`),
    uniqueIndex("payments_provider_reference_uq").on(t.method, t.providerReference),
    uniqueIndex("payments_checkout_request_uq").on(t.checkoutRequestId),
    index("payments_order_idx").on(t.orderId),
  ],
);

// ---------------------------------------------------------------------------
// Order history – every status and payment change, who made it and when.
// ---------------------------------------------------------------------------
export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    /** e.g. "status", "payment", "note". */
    kind: text("kind").notNull(),
    fromValue: text("from_value"),
    toValue: text("to_value"),
    note: text("note"),
    /** Staff user id (text so history survives if an account is removed). */
    actorId: text("actor_id"),
    actorName: text("actor_name"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId, t.createdAt)],
);
