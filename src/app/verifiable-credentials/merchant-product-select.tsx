"use client";

import { Merchant } from "@/db/schema/merchants";
import { Product } from "@/db/schema/products";
import { useState } from "react";

export function MerchantProductSelect({
  merchantsList,
  productsList,
}: {
  merchantsList: Merchant[];
  productsList: Product[];
}) {
  const [selectedMerchantId, setSelectedMerchantId] = useState<string>("");

  const filteredProducts = selectedMerchantId
    ? productsList.filter(
        (product) => product.merchantId === selectedMerchantId,
      )
    : [];

  return (
    <>
      <div>
        <label htmlFor="issuerId">Issuer</label>
        <select
          id="issuerId"
          name="issuerId"
          required
          className="border border-white"
          onChange={(e) => {
            const merchantId =
              e.currentTarget.selectedOptions[0]?.getAttribute(
                "data-merchant-id",
              ) || "";
            setSelectedMerchantId(merchantId);
          }}
        >
          <option value="">Select an issuer</option>
          {merchantsList.map((merchant) => (
            <option
              key={merchant.id}
              value={merchant.issuerId}
              data-merchant-id={merchant.id}
            >
              {merchant.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="subjectId">Subject/Product (Optional)</label>
        <select id="subjectId" name="subjectId" className="border border-white">
          <option value="">Select a subject</option>
          {filteredProducts.map((product) => (
            <option key={product.id} value={product.subjectId}>
              {product.name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
