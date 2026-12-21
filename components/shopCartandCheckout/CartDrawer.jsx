"use client";
import Link from "next/link";
import { useContextElement } from "@/context/Context";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import he from 'he';
import { useLocale } from "next-intl";
import { useMenu } from '../../context/MenuContext';
import VideoPanel from "../VideoPanel";
import CartPromoProgressBars from "./CartPromoProgressBars";

export default function CartDrawer() {
  const { isLoading: isMenuLoading, error: isMenuError, currency } = useMenu();
  const locale = useLocale();
  const [error, setError] = useState(null);
  const { cartProducts, setCartProducts, totalPrice, rawSubtotal, cashbackDiscountAmount, appliedCashbackRule } = useContextElement();
  const pathname = usePathname();
  const closeCart = () => {
    document
      .getElementById("cartDrawerOverlay")
      .classList.remove("page-overlay_visible");
    document.getElementById("cartDrawer").classList.remove("aside_visible");
  };
  // const setQuantity = (id, quantity, productQty) => {
  //   if (quantity >= 1 && quantity <= productQty) {
  //     setError(null);
  //     const item = cartProducts.filter((elm) => elm.product_id == id)[0];
  //     const items = [...cartProducts];
  //     const itemIndex = items.indexOf(item);
  //     item.quantity = quantity;
  //     items[itemIndex] = item;
  //     setCartProducts(items);
  //   } else {
  //     setError("Quantity is more than available quantity");
  //   }
  // };

  const setQuantity = (id, quantity, productQty, maxOrderQty) => {
    // Determine dynamic max allowed per product
    const MAX_LIMIT =
      maxOrderQty && maxOrderQty > 0
        ? maxOrderQty
        : productQty; // fallback to available stock

    // Check stock limit
    const withinStock = quantity >= 1 && quantity <= productQty;

    // Check max purchase limit
    const withinLimit = quantity <= MAX_LIMIT;

    if (withinStock && withinLimit) {
      setError(null);

      const items = [...cartProducts];

      // Update the paid product
      const paidItemIndex = items.findIndex(
        (item) => item.product_id == id && !item.is_gift
      );

      if (paidItemIndex !== -1) {
        items[paidItemIndex].quantity = quantity;
      }

      // Update the related gift item
      const giftItemIndex = items.findIndex(
        (item) =>
          item.product_id == id &&
          item.is_gift &&
          item.selection_rule != "least_expensive"
      );

      if (giftItemIndex !== -1) {
        items[giftItemIndex].quantity = quantity;
      }

      setCartProducts(items);
    } else {
      setError(
        !withinStock
          ? "Quantity is more than available quantity"
          : `Maximum allowed quantity is ${MAX_LIMIT}`
      );
    }
  };
  const removeItem = (id) => {
    setCartProducts((pre) => [...pre.filter((elm) => !(elm.product_id == id && !elm.is_gift))]);
  };
  useEffect(() => {
    closeCart();
  }, [pathname]);

  // Calculate progress towards free shipping
  const freeShippingThreshold = 6;
  const progressPercentage = Math.min(
    (totalPrice / freeShippingThreshold) * 100,
    100
  );

  const subTotalPrice = (elm) => {
    const currentUTC = new Date(); // Current UTC time
    const currentGST = new Date(currentUTC.getTime() + (4 * 60 * 60 * 1000)); // Add 4 hours for GST
    const current_date_time = currentGST.toISOString().slice(0, 19).replace("T", " ");
    const qty = Number(elm.quantity || 1);
    const originalLine = (Number(elm.price) * qty).toFixed(currency.decimals);

    if (elm?.is_gift) {
      return (
        <span className="d-inline-flex align-items-center flex-wrap justify-content-end gap-1">
          {Number(elm.price) > 0 && (
            <span className="money price price-old">{originalLine}{currency.symbol}</span>
          )}
          <span className="cart-drawer-item__price money price price-sale">{(0).toFixed(currency.decimals)}{currency.symbol}</span>
        </span>
      );
    }

    const hasActiveDiscount = Boolean(
      elm?.discount &&
        new Date(current_date_time) >= new Date(elm.discount.start_date) &&
        new Date(current_date_time) <= new Date(elm.discount.end_date)
    );

    if (hasActiveDiscount) {
      const discountedUnit =
        elm.discount.discount_type === "amount"
          ? (elm.discount.final_price != null
              ? Number(elm.discount.final_price)
              : Math.max(0, Number(elm.price) - Number(elm.discount.value || 0)))
          : Number(elm.price) - (Number(elm.price) / 100) * Number(elm.discount.value || 0);
      return (
        <span className="d-inline-flex align-items-center flex-wrap justify-content-end">
          <span className="money price price-old">{originalLine}{currency.symbol}</span>
          <span className="cart-drawer-item__price money price price-sale">{(discountedUnit * qty).toFixed(currency.decimals)}{ currency.symbol }</span>
        </span>
      );
    } else if(elm?.sale_price && Number(elm.sale_price) > 0 && Number(elm.sale_price) < Number(elm.price)) {
      return (
        <span className="d-inline-flex align-items-center flex-wrap justify-content-end">
          <span className="money price price-old">{originalLine}{currency.symbol}</span>
          <span className="cart-drawer-item__price money price price-sale">{(Number(elm.sale_price) * qty).toFixed(currency.decimals)}{ currency.symbol }</span>
        </span>
      );
    } else if (appliedCashbackRule && !elm.is_gift && !hasActiveDiscount && (appliedCashbackRule.product_type === 'all' || (appliedCashbackRule.product_ids || []).map(Number).includes(Number(elm.product_id)))) {
      const discounted = elm.price - (elm.price / 100 * Number(appliedCashbackRule.cashback_percentage || 0));
      return (
        <span className="d-inline-flex align-items-center flex-wrap justify-content-end">
          <span className="money price price-old">{originalLine}{currency.symbol}</span>
          <span className="cart-drawer-item__price money price price-sale">{(discounted * qty).toFixed(currency.decimals)}{ currency.symbol }</span>
        </span>
      );
    } else {
      return <span className="cart-drawer-item__price money price">{originalLine}{ currency.symbol }</span>;
    }
  };

  return (
    <>
      <div
        className="aside aside_right overflow-hidden cart-drawer "
        id="cartDrawer"
      >
        <div className="aside-header d-flex align-items-center">
          <h3 className="text-uppercase fs-6 mb-0">
            SHOPPING BAG (
            <span className="cart-amount js-cart-items-count">
              {cartProducts.length}
            </span>{" "}
            )
          </h3>
          <button
            onClick={closeCart}
            className="btn-close-lg js-close-aside btn-close-aside ms-auto"
          ></button>
        </div>
        <h6 style={{ color: "red" }}>{error && error}</h6>
        {cartProducts.length ? (
          <div className="aside-content cart-drawer-items-list">
            {cartProducts.map((elm, i) => (
              <React.Fragment key={i}>
                <div className="cart-drawer-item d-flex position-relative">
                  <div className="position-relative">
                    <Image
                      loading="lazy"
                      className="cart-drawer-item__img"
                      width={330}
                      height={400}
                      style={{ height: "fit-content" }}
                      src={elm.image ? `${process.env.NEXT_PUBLIC_API_URL}storage/${elm.image}` : `${process.env.NEXT_PUBLIC_API_URL}storage/${elm?.images && JSON.parse(elm.images)[0]}`}
                      alt="image"
                    />
                  </div>
                  <div className="cart-drawer-item__info flex-grow-1">
                    <h6 className="cart-drawer-item__title fw-normal">
                      {elm?.product_name && he.decode(elm.product_name)}
                      {elm?.is_gift && (
                        <span className="cart-gift-tag ms-1">
                          {locale === "ar" ? "هدية مجانية" : "Complimentary"}
                        </span>
                      )}
                      {(() => {
                        const nowUtc = new Date();
                        const nowGst = new Date(nowUtc.getTime() + 4 * 60 * 60 * 1000)
                          .toISOString()
                          .slice(0, 19)
                          .replace("T", " ");
                        const itemHasOwnDiscount =
                          Boolean(
                            elm?.discount &&
                              new Date(nowGst) >= new Date(elm.discount.start_date) &&
                              new Date(nowGst) <= new Date(elm.discount.end_date)
                          ) ||
                          Boolean(
                            elm?.sale_price &&
                              Number(elm.sale_price) > 0 &&
                              Number(elm.sale_price) < Number(elm.price)
                          );
                        return (
                          appliedCashbackRule &&
                          !elm.is_gift &&
                          !itemHasOwnDiscount &&
                          (appliedCashbackRule.product_type === "all" ||
                            (appliedCashbackRule.product_ids || [])
                              .map(Number)
                              .includes(Number(elm.product_id)))
                        );
                      })() && (
                        <span className="badge bg-success-subtle text-success ms-1" style={{ fontSize: '11px' }}>
                          {appliedCashbackRule.cashback_percentage}% Off
                        </span>
                      )}
                    </h6>
                    {/* <p className="cart-drawer-item__option text-secondary">
                      Color: Yellow
                    </p>
                    <p className="cart-drawer-item__option text-secondary">
                      Size: L
                    </p> */}
                    <div className="d-flex align-items-center justify-content-between mt-1">
                    {!elm.is_gift ? <div className="qty-control position-relative">
                        <input
                          type="number"
                          name="quantity"
                          onChange={(e) =>
                            setQuantity(elm.product_id, e.target.value / 1, elm.product_qty, elm?.maximum_order_quantity)
                          }
                          value={elm.quantity}
                          min="1"
                          className="qty-control__number border-0 text-center"
                          readOnly
                        />
                        <div
                          onClick={() => {
                            setQuantity(elm.product_id, elm.quantity - 1, elm.product_qty, elm?.maximum_order_quantity);
                          }}
                          className="qty-control__reduce text-start"
                        >
                          -
                        </div>
                        <div
                          onClick={() => setQuantity(elm.product_id, elm.quantity + 1, elm.product_qty, elm?.maximum_order_quantity)}
                          className="qty-control__increase text-end"
                        >
                          +
                        </div>
                      </div> : 1}

                        {subTotalPrice(elm)}
                      
                    </div>
                  </div>

                  {!elm?.is_gift && (
                    <button
                      onClick={() => removeItem(elm.product_id)}
                      className="btn-close-xs position-absolute top-0 end-0 js-cart-item-remove"
                    ></button>
                  )}
                </div>
                <hr className="cart-drawer-divider" />
              </React.Fragment>
            ))}

            {/* Free Shipping Progress Bar */}
           
          </div>
        ) : (
          <div className="fs-18 mt-5 px-5 flex-grow-1">
            Your cart is empty. Start shopping!
          </div>
        )}
        <div className="cart-drawer-actions w-100">
          <CartPromoProgressBars locale={locale} />
          <hr className="cart-drawer-divider my-2" />
          <div className="d-flex justify-content-between">
            <h6 className="fs-base fw-medium">SUBTOTAL:</h6>
            <span className="cart-subtotal fw-medium">{totalPrice.toFixed(currency.decimals)}{ currency.symbol }</span>
          </div>
          {cartProducts.length ? (
            <>
              <Link href={`/${locale}/shop-cart`} className="btn btn-light mt-3 d-block">
                View Cart
              </Link>
              <Link
                href={`/${locale}/shop-checkout`}
                className="btn btn-primary mt-3 d-block"
              >
                Checkout
              </Link>
            </>
          ) : (
            <Link href={`/${locale}/shop`} className="btn btn-light mt-3 d-block">
              Explore shop
            </Link>
          )}
        </div>
      </div>
      <div
        id="cartDrawerOverlay"
        onClick={closeCart}
        className="page-overlay"
      ></div>
    </>
  );
}
