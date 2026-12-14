"use client";
import React, { useState } from "react";
import Image from "next/image";
import he from "he";
import { useContextElement } from "@/context/Context";
import { useMenu } from "@/context/MenuContext";

const stripHtmlToText = (rawHtml) => {
  if (!rawHtml || typeof rawHtml !== "string") return "";
  const withLineBreaks = rawHtml
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(p|div|li|h[1-6])\s*>/gi, "\n");
  const withoutTags = withLineBreaks.replace(/<[^>]*>/g, "");
  return he
    .decode(withoutTags)
    .replace(/\u00A0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

const BANNER_COPY = {
  en: {
    badgeIncluded: "COMPLIMENTARY GIFT INCLUDED",
    badgeLocked: "COMPLIMENTARY GIFT",
    autoIncludedSub: "Automatically included with your order • FREE",
    includedPill: "Included",
    viewGift: "View Gift",
    close: "Close",
    modalSubtitle: (min, sym) =>
      `Complimentary with eligible orders of ${min} ${sym} or more (after discounts).`,
    worthFree: "Complimentary • 0.000",
    progressText: (amt, sym, name) =>
      name
        ? `Add ${amt} ${sym} more to receive your complimentary ${name}`
        : `Add ${amt} ${sym} more to receive your complimentary gift`,
  },
  ar: {
    badgeIncluded: "هدية مجانية مشمولة",
    badgeLocked: "هدية مجانية",
    autoIncludedSub: "تُضاف تلقائياً مع طلبك • مجاناً",
    includedPill: "مشمولة",
    viewGift: "عرض الهدية",
    close: "إغلاق",
    modalSubtitle: (min, sym) =>
      `هدية مجانية للطلبات المؤهلة بقيمة ${min} ${sym} أو أكثر (بعد الخصم).`,
    worthFree: "مجاناً • 0.000",
    progressText: (amt, sym, name) =>
      name
        ? `أضف ${amt} ${sym} للحصول على ${name} مجاناً مع طلبك`
        : `أضف ${amt} ${sym} للحصول على هديتك المجانية`,
  },
};

export default function ComplimentaryGiftBanner({
  gift,
  locale = "en",
  showProgressWhenBelow = true,
}) {
  const { promoProgress, cartProducts } = useContextElement();
  const { currency } = useMenu();

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const lang = locale === "ar" ? "ar" : "en";
  const copy = BANNER_COPY[lang];
  const decimals = currency?.decimals ?? 3;
  const symbol = currency?.symbol ? currency.symbol.trim() : "KWD";

  const paidProducts = (cartProducts || []).filter((p) => !p?.is_gift);
  const foc = promoProgress?.foc;

  if (paidProducts.length === 0 || !foc?.hasRule) return null;

  const liveThresholdGift =
    foc.activeThreshold?.gifts?.find(
      (g) =>
        foc.giftProduct && Number(g.product_id) === Number(foc.giftProduct.product_id)
    ) ||
    foc.activeThreshold?.gifts?.[0] ||
    foc.nextThreshold?.gifts?.[0] ||
    null;

  const activeGift = gift || foc.giftProduct || liveThresholdGift;
  const giftName = activeGift?.product_name
    ? he.decode(activeGift.product_name)
    : "Discovery Box";
  const rawGiftDescription =
    activeGift?.product_description ||
    activeGift?.description ||
    liveThresholdGift?.product_description ||
    liveThresholdGift?.description ||
    "";
  const cleanGiftDescription = stripHtmlToText(rawGiftDescription);
  const giftImageSrc = activeGift?.image
    ? `${process.env.NEXT_PUBLIC_API_URL}storage/${activeGift.image}`
    : null;

  // Below threshold state
  if (!foc.isUnlocked) {
    if (!showProgressWhenBelow) return null;
    return (
      <div
        className="complimentary-gift-card complimentary-gift-card--pending my-3"
        dir={lang === "ar" ? "rtl" : "ltr"}
      >
        <div className="complimentary-gift-card__main">
          <div className="complimentary-gift-card__left">
            {giftImageSrc && (
              <div className="complimentary-gift-card__thumb complimentary-gift-card__thumb--muted">
                <Image
                  src={giftImageSrc}
                  alt={giftName}
                  width={56}
                  height={56}
                  className="complimentary-gift-card__img"
                />
              </div>
            )}
            <div className="complimentary-gift-card__copy">
              <span className="complimentary-gift-card__eyebrow complimentary-gift-card__eyebrow--muted">
                {copy.badgeLocked}
              </span>
              <h5 className="complimentary-gift-card__title">
                {copy.progressText(
                  foc.remaining.toFixed(decimals),
                  symbol,
                  activeGift?.product_name ? giftName : ""
                )}
              </h5>
              <div className="complimentary-gift-card__progress-track">
                <div
                  className="complimentary-gift-card__progress-fill"
                  style={{ width: `${Math.min(100, Math.max(0, foc.percent))}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Unlocked state
  if (!activeGift) return null;

  return (
    <>
      <div
        className="complimentary-gift-card my-3"
        dir={lang === "ar" ? "rtl" : "ltr"}
      >
        <div className="complimentary-gift-card__main">
          <div className="complimentary-gift-card__left">
            {giftImageSrc && (
              <div className="complimentary-gift-card__thumb">
                <Image
                  src={giftImageSrc}
                  alt={giftName}
                  width={56}
                  height={56}
                  className="complimentary-gift-card__img"
                />
              </div>
            )}
            <div className="complimentary-gift-card__copy">
              <span className="complimentary-gift-card__eyebrow">
                {copy.badgeIncluded}
              </span>
              <h5 className="complimentary-gift-card__title">{giftName}</h5>
              <p className="complimentary-gift-card__sub">{copy.autoIncludedSub}</p>
            </div>
          </div>

          <div className="complimentary-gift-card__actions">
            <span className="complimentary-gift-card__pill-included">
              <span>{copy.includedPill}</span>
              <svg
                width="12"
                height="12"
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
            </span>

            <button
              type="button"
              className="complimentary-gift-card__btn"
              onClick={() => setIsPreviewOpen(true)}
            >
              {copy.viewGift}
            </button>
          </div>
        </div>
      </div>

      {isPreviewOpen && (
        <div
          className="complimentary-gift-modal-backdrop"
          onClick={() => setIsPreviewOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="complimentary-gift-modal"
            dir={lang === "ar" ? "rtl" : "ltr"}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="complimentary-gift-modal__close"
              onClick={() => setIsPreviewOpen(false)}
              aria-label={copy.close}
            >
              ×
            </button>
            {giftImageSrc && (
              <div className="complimentary-gift-modal__media">
                <Image
                  src={giftImageSrc}
                  alt={giftName}
                  width={260}
                  height={260}
                  className="complimentary-gift-modal__img"
                />
              </div>
            )}
            <span className="complimentary-gift-card__eyebrow">
              {copy.badgeIncluded}
            </span>
            <h4 className="complimentary-gift-modal__title">{giftName}</h4>
            <p className="complimentary-gift-modal__desc">
              {cleanGiftDescription || copy.modalSubtitle(foc.minThreshold, symbol)}
            </p>
            <div className="complimentary-gift-modal__price">
              {copy.worthFree} {symbol}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
