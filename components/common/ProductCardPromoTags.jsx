"use client";

import React, { useMemo } from "react";
import he from "he";
import { useContextElement } from "@/context/Context";

/**
 * Parses a backend GST datetime string ("YYYY-MM-DD HH:mm:ss") safely across browsers.
 */
function parseGSTDate(dateStr) {
  if (!dateStr) return null;
  if (dateStr instanceof Date) return isNaN(dateStr.getTime()) ? null : dateStr;
  if (typeof dateStr !== "string") return null;
  const clean = dateStr.trim();
  if (!clean) return null;
  const iso = clean.replace(" ", "T");
  const hasTz =
    iso.includes("+") || iso.endsWith("Z") || /-\d{2}:\d{2}$/.test(iso);
  const parsed = new Date(hasTz ? iso : `${iso}+04:00`);
  return isNaN(parsed.getTime()) ? new Date(clean.replace(/-/g, "/")) : parsed;
}

/**
 * Checks whether a product's individual/group discount is currently active in GST (UTC+4).
 */
export function isProductDiscountActive(discount) {
  if (!discount) return false;
  const now = Date.now();

  if (discount.start_date) {
    const start = parseGSTDate(discount.start_date);
    if (start && now < start.getTime()) return false;
  }

  if (discount.end_date) {
    const end = parseGSTDate(discount.end_date);
    if (end && now > end.getTime()) return false;
  }

  return true;
}

function formatCleanPercent(val) {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return "0";
  return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(2)));
}

/**
 * Stacked top-left product card badges matching the UAE storefront design:
 *   1. Optional custom product label (e.g. "HOT" in red / custom label_color)
 *   2. Out Of Stock OR Active Sale X% badge
 *   3. Forest-green Promotion Master badge ("BUY 2 GET 20% OFF", "BUY 2 GET 1 FREE", etc.)
 *
 * Accepts `locale` as a prop (defaults to "en") so it works both inside `NextIntlClientProvider`
 * routes and `(withoutTranslation)` routes without throwing missing-context errors.
 */
export default function ProductCardPromoTags({
  product,
  locale = "en",
  showCustomLabel = true,
  outOfStockText,
}) {
  const { cashbackRulesContext = [], promotionsContext = [] } =
    useContextElement() || {};

  const isAr = locale === "ar";
  const productId = Number(product?.product_id);
  const isOutOfStock = Number(product?.product_qty ?? 0) <= 0;
  const discountActive = useMemo(
    () => isProductDiscountActive(product?.discount),
    [product?.discount]
  );

  const promoBadgeText = useMemo(() => {
    if (!product || isOutOfStock || !productId) return null;

    // 1. Check Buy X Get Y (BOGO) promotions first
    if (Array.isArray(promotionsContext) && promotionsContext.length > 0) {
      const matchingBogo = promotionsContext.find(
        (promo) =>
          Array.isArray(promo?.buy_products) &&
          promo.buy_products.some((p) => Number(p?.product_id) === productId)
      );

      if (matchingBogo) {
        const buyQty = Number(matchingBogo.buy_quantity) || 1;
        const getQty = Number(matchingBogo.get_quantity) || 1;
        if (isAr) {
          return `اشتري ${buyQty} واحصل على ${getQty} مجاناً`;
        }
        return matchingBogo.name
          ? he.decode(String(matchingBogo.name))
          : `BUY ${buyQty} GET ${getQty} FREE`;
      }
    }

    // 2. Check Quantity / Subtotal Percentage Discount rules (e.g. "Buy 2 Get 20% OFF")
    // Individual discounted items are excluded from cashback/subtotal % discount in Context.jsx
    if (
      !discountActive &&
      Array.isArray(cashbackRulesContext) &&
      cashbackRulesContext.length > 0
    ) {
      const matchingRule = cashbackRulesContext.find((rule) => {
        const pct = Number(rule?.cashback_percentage || 0);
        if (pct <= 0) return false;
        if (rule?.product_type === "group") {
          return (rule?.product_ids || []).map(Number).includes(productId);
        }
        return true; // 'all'
      });

      if (matchingRule) {
        const minQty = Number(matchingRule.min_qty || 1);
        const pctStr = formatCleanPercent(matchingRule.cashback_percentage);
        if (isAr) {
          return minQty > 1
            ? `اشتري ${minQty} واحصل على خصم ${pctStr}%`
            : `خصم ${pctStr}%`;
        }
        return minQty > 1
          ? `BUY ${minQty} GET ${pctStr}% OFF`
          : `${pctStr}% OFF`;
      }
    }

    return null;
  }, [
    product,
    productId,
    isOutOfStock,
    discountActive,
    promotionsContext,
    cashbackRulesContext,
    isAr,
  ]);

  const hasCustomLabel = Boolean(showCustomLabel && product?.label_name);
  const resolvedOutOfStock =
    outOfStockText || (isAr ? "نفذت الكمية" : "Out Of Stock");

  const saleBadgeText = useMemo(() => {
    if (!discountActive || !product?.discount) return null;
    if (product.discount.discount_type === "percent") {
      const val = formatCleanPercent(product.discount.value);
      return isAr ? `خصم ${val}%` : `Sale ${val}%`;
    }
    return isAr ? "تخفيض" : "Sale";
  }, [discountActive, product?.discount, isAr]);

  if (!hasCustomLabel && !isOutOfStock && !saleBadgeText && !promoBadgeText) {
    return null;
  }

  return (
    <div className="pc-promo-badges">
      {hasCustomLabel && (
        <span
          className="pc-badge pc-badge--custom"
          style={{ backgroundColor: product.label_color || "#d6001c" }}
        >
          {he.decode(String(product.label_name))}
        </span>
      )}

      {isOutOfStock ? (
        <span className="pc-badge pc-badge--oos">{resolvedOutOfStock}</span>
      ) : (
        <>
          {saleBadgeText && (
            <span className="pc-badge pc-badge--sale">{saleBadgeText}</span>
          )}
          {promoBadgeText && (
            <span className="pc-badge pc-badge--promo">{promoBadgeText}</span>
          )}
        </>
      )}
    </div>
  );
}
