import {
  pgTable,
  uuid,
  timestamp,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";
import { products } from "./products";
import { verifiableCredentials } from "./verifiable-credentials";

/**
 * Product Credentials Junction Table
 *
 * Establishes the many-to-many relationship between products and verifiable credentials.
 * This table tracks which credentials are associated with which products, supporting
 * business models where products require credential verification or where credentials
 * grant access to specific products.
 *
 * Key features:
 * - Many-to-many relationship mapping
 * - Association timestamp tracking
 * - Composite primary key for efficient lookups
 * - Support for credential-gated commerce
 * - Flexible product-credential associations
 *
 * Use cases:
 * - Age-gated products requiring age verification credentials
 * - Professional services requiring certification credentials
 * - Membership products requiring membership credentials
 * - Licensed products requiring license verification
 * - Educational products requiring academic credentials
 * - Healthcare products requiring medical credentials
 *
 * Business logic considerations:
 * - A product can require multiple types of credentials
 * - A credential can grant access to multiple products
 * - Association timestamp enables audit trails
 * - Supports dynamic credential-product relationships
 * - Enables complex business rule implementations
 *
 * Example scenarios:
 * - Alcohol sales requiring age verification
 * - Software tools requiring professional certification
 * - Medical devices requiring healthcare provider credentials
 * - Educational content requiring enrollment verification
 *
 * Relationships:
 * - Many-to-one with products
 * - Many-to-one with verifiable_credentials
 */
export const productCredentials = pgTable(
  "product_credentials",
  {
    // Reference to the product requiring credential verification
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id),

    // Reference to the credential associated with the product
    credentialId: uuid("credential_id")
      .notNull()
      .references(() => verifiableCredentials.id),

    // Timestamp when the product-credential association was created
    associatedAt: timestamp("associated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    // Composite primary key to ensure unique product-credential pairs
    primaryKey({ columns: [table.productId, table.credentialId] }),
    // Product-based queries for finding required credentials
    index("idx_product_credentials_product").on(table.productId),
    // Credential-based queries for finding associated products
    index("idx_product_credentials_credential").on(table.credentialId),
    // Association timestamp for chronological tracking
    index("idx_product_credentials_associated").on(table.associatedAt.desc()),
  ],
);

export type ProductCredential = typeof productCredentials.$inferSelect;
export type NewProductCredential = typeof productCredentials.$inferInsert;