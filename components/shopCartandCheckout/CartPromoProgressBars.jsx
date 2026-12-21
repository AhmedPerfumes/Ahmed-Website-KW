"use client";
import React from "react";
import he from "he";
import { useContextElement } from "@/context/Context";
import { useMenu } from "@/context/MenuContext";

const COPY = {
  en: {
    shippingPending: (amt, sym) => `Add ${amt} ${sym} for complimentary delivery`,
    shippingUnlocked: "Complimentary delivery",
    freeBadge: "FREE",
    discountPending: (rem, pct) =>
      `Add ${rem} more ${rem === 1 ? "item" : "items"} for ${pct}% off`,
    discountUnlocked: (pct) => `${pct}% off applied`,
    focPending: (amt, sym, name) =>
      name
        ? `Add ${amt} ${sym} for complimentary ${name}`
        : `Add ${amt} ${sym} for a complimentary gift`,
    focUnlocked: (name) =>
      name ? `Complimentary ${name}` : "Complimentary gift included",
    includedBadge: "INCLUDED",
  },
  ar: {
    shippingPending: (amt, sym) => `أضف ${amt} ${sym} للحصول على توصيل مجاني`,
    shippingUnlocked: "توصيل مجاني للطلب",
    freeBadge: "مجاني",
    discountPending: (rem, pct) =>
      `أضف ${rem} ${rem === 1 ? "منتج" : "منتجات"} للحصول على خصم ${pct}%`,
    discountUnlocked: (pct) => `تم تطبيق خصم ${pct}%`,
    focPending: (amt, sym, name) =>
      name
        ? `أضف ${amt} ${sym} للحصول على ${name} مجاناً`
        : `أضف ${amt} ${sym} للحصول على هدية مجانية`,
    focUnlocked: (name) =>
      name ? `هدية مجانية: ${name}` : "تمت إضافة الهدية المجانية",
    includedBadge: "مشمولة",
  },
};

const CheckSvg = () => (
  <svg
    width="10"
    height="10"
    viewBox="0 0 12 12"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M2.25 6.25L4.75 8.75L9.75 3.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const DeliveryIcon = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M1.5 3.5H10V11H1.5V3.5Z"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinejoin="round"
    />
    <path
      d="M10 6H12.6L14.5 8.2V11H10V6Z"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinejoin="round"
    />
    <circle cx="4.25" cy="12.25" r="1.25" stroke="currentColor" strokeWidth="1.25" />
    <circle cx="12" cy="12.25" r="1.25" stroke="currentColor" strokeWidth="1.25" />
  </svg>
);

const TagIcon = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M2.25 8.4V3.25C2.25 2.7 2.7 2.25 3.25 2.25H8.4L13.6 7.45C14 7.85 14 8.5 13.6 8.9L8.9 13.6C8.5 14 7.85 14 7.45 13.6L2.25 8.4Z"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinejoin="round"
    />
    <circle cx="5.25" cy="5.25" r="0.9" fill="currentColor" />
  </svg>
);

const GiftIcon = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <rect
      x="2"
      y="5.5"
      width="12"
      height="2.5"
      rx="0.5"
      stroke="currentColor"
      strokeWidth="1.25"
    />
    <path
      d="M3 8V13.25C3 13.53 3.22 13.75 3.5 13.75H12.5C12.78 13.75 13 13.53 13 13.25V8"
      stroke="currentColor"
      strokeWidth="1.25"
    />
    <path d="M8 5.5V13.75" stroke="currentColor" strokeWidth="1.25" />
    <path
      d="M8 5.5H5.4C4.57 5.5 4 4.95 4 4.2C4 3.45 4.6 2.9 5.4 2.9C6.8 2.9 8 5.5 8 5.5Z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M8 5.5H10.6C11.43 5.5 12 4.95 12 4.2C12 3.45 11.4 2.9 10.6 2.9C9.2 2.9 8 5.5 8 5.5Z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

export default function CartPromoProgressBars({ locale = "en" }) {
  const { promoProgress } = useContextElement();
  const { currency } = useMenu();

  if (!promoProgress) return null;

  const lang = locale === "ar" ? "ar" : "en";
  const copy = COPY[lang];
  const decimals = currency?.decimals ?? 3;
  const symbol = currency?.symbol ? currency.symbol.trim() : "KWD";

  const { shipping, discount, foc } = promoProgress;
  const focGiftName = foc?.giftProduct?.product_name
    ? he.decode(foc.giftProduct.product_name)
    : "";

  const tiers = [
    {
      key: "shipping",
      show: true,
      icon: <DeliveryIcon />,
      isUnlocked: shipping.isUnlocked,
      percent: shipping.percent,
      label: shipping.isUnlocked
        ? copy.shippingUnlocked
        : copy.shippingPending(shipping.remaining.toFixed(decimals), symbol),
      meta: shipping.isUnlocked
        ? copy.freeBadge
        : `${Math.round(shipping.percent)}%`,
    },
    discount?.hasRule
      ? {
          key: "discount",
          show: true,
          icon: <TagIcon />,
          isUnlocked: discount.isUnlocked,
          percent: discount.percent,
          label: discount.isUnlocked
            ? copy.discountUnlocked(discount.percentage)
            : copy.discountPending(discount.itemsRemaining, discount.percentage),
          meta: discount.isUnlocked
            ? `-${discount.percentage}%`
            : `${Math.min(discount.eligibleQty, discount.minQty)}/${discount.minQty}`,
        }
      : null,
    foc?.hasRule
      ? {
          key: "foc",
          show: true,
          icon: <GiftIcon />,
          isUnlocked: foc.isUnlocked,
          percent: foc.percent,
          label: foc.isUnlocked
            ? copy.focUnlocked(focGiftName)
            : copy.focPending(foc.remaining.toFixed(decimals), symbol, focGiftName),
          meta: foc.isUnlocked
            ? copy.includedBadge
            : `${Math.round(foc.percent)}%`,
        }
      : null,
  ].filter(Boolean);

  return (
    <div className="atelier-perks-ledger" dir={lang === "ar" ? "rtl" : "ltr"}>
      {tiers.map((tier) => (
        <div
          key={tier.key}
          className={`atelier-perks-tier ${tier.isUnlocked ? "is-unlocked" : ""}`}
        >
          <div className="atelier-perks-tier__row">
            <span className="atelier-perks-tier__label">
              <span className="atelier-perks-tier__icon">{tier.icon}</span>
              <span className="atelier-perks-tier__text">{tier.label}</span>
            </span>
            <span className="atelier-perks-tier__meta">
              {tier.meta}
              {tier.isUnlocked && <CheckSvg />}
            </span>
          </div>
          <div
            className="atelier-perks-tier__track"
            role="progressbar"
            aria-valuenow={Math.round(tier.percent)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="atelier-perks-tier__fill"
              style={{ width: `${Math.min(100, Math.max(0, tier.percent))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
