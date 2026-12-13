"use client";

import { useContextElement } from "@/context/Context";
import { useMenu } from '@/context/MenuContext';
import { useEffect, useRef, useState } from "react";
import he from 'he';
import Link from "next/link";
import Pagination1 from "../common/Pagination1";

export default function OrderCompleted() {
  const { cartProducts, totalPrice, freeShippingFlag, orderDetails, setCartProducts, setOrderDetails, appliedCashbackRule } = useContextElement();
  const { shippingServiceCharges, vatTax, isLoading: isMenuLoading, error: isMenuError, currency } = useMenu();
  // console.log('...', freeShippingFlag);
  const [showDate, setShowDate] = useState(false);
  const [orderData, setorderData] = useState(null);
  const hasFiredPurchase = useRef(false);

  useEffect(() => {
    setShowDate(true);
    localStorage.setItem('cartList', []);
    setCartProducts([]);

    // ✅ Fire purchase events exactly once
    if (orderDetails && orderDetails.order_id && !hasFiredPurchase.current) {
      hasFiredPurchase.current = true;

      const gaItems = (orderDetails.products || []).map((item) => ({
        item_id: item.product_id?.toString(),
        item_name: he.decode(item.product_name || item.name || ""),
        price: Number(item.price),
        quantity: Number(item.qty),
      }));
      const gaValue = gaItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

      // ---- GA4 Purchase (TikTok listener in layout.jsx maps to ttq.track("Purchase")) ----
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: "purchase",
        ecommerce: {
          transaction_id: orderDetails.order_id,
          affiliation: "Ahmed Al Maghribi Perfumes Kuwait",
          value: gaValue,
          currency: currency?.code || "KWD",
          items: gaItems,
        },
      });

      // ---- Meta Pixel Purchase ----
      if (typeof window.fbq === "function") {
        window.fbq("track", "Purchase", {
          content_ids: (orderDetails.products || []).map((item) => item.product_id?.toString()),
          content_type: "product",
          contents: (orderDetails.products || []).map((item) => ({ id: item.product_id?.toString(), quantity: item.qty })),
          value: gaValue,
          currency: currency?.code || "KWD",
          order_id: orderDetails.order_id,
        });
      }
    }
  }, [orderDetails]);

  if (isMenuLoading) {
    return <div><Pagination1 /></div>;
  }
  if (isMenuError) {
    return <div>{ isMenuError }</div>;
  }

  const subTotalPrice = (elm) => {
    const currentUTC = new Date(); // Current UTC time
    const currentGST = new Date(currentUTC.getTime() + (4 * 60 * 60 * 1000)); // Add 4 hours for GST
    const current_date_time = currentGST.toISOString().slice(0, 19).replace("T", " ");

    const qty = Number(elm.qty || elm.quantity || 1);
    const unitPrice = Number(elm.price * 1);
    const originalTotal = (unitPrice * qty).toFixed(currency.decimals);

    if (elm.is_gift) {
      return (
        <td>
          <span className="money price price-old">{originalTotal}{currency.symbol}</span>
          <span className="money price price-sale">0.000{currency.symbol}</span>
          <br /><span style={{ color: '#28a745', fontWeight: 'bold', fontSize: '12px' }}>🎁 Free Gift</span>
        </td>
      );
    }

    const hasActiveDiscountObj =
      elm?.discount &&
      typeof elm.discount === "object" &&
      (!elm.discount.start_date ||
        !elm.discount.end_date ||
        (new Date(current_date_time) >= new Date(elm.discount.start_date) &&
          new Date(current_date_time) <= new Date(elm.discount.end_date)));

    if (hasActiveDiscountObj) {
      const discountType = elm.discount.discount_type || "percent";
      const discountVal = Number(elm.discount.value || 0);
      const campaignLabel = elm.campaign || elm.discount.name || "";

      if (discountType === "amount" && (discountVal > 0 || elm.discount.final_price != null)) {
        const discountedUnit =
          elm.discount.final_price != null
            ? Number(elm.discount.final_price)
            : Math.max(0, unitPrice - discountVal);
        const saleTotal = (discountedUnit * qty).toFixed(currency.decimals);
        return (
          <td>
            <span className="money price price-old">{originalTotal}{currency.symbol}</span>
            <span className="money price price-sale">{saleTotal}{currency.symbol}</span>
            {campaignLabel && (
              <>
                <br /><span style={{ color: '#28a745', fontWeight: 'bold', fontSize: '12px' }}>🏷️ ({campaignLabel})</span>
              </>
            )}
          </td>
        );
      }

      if (discountType === "percent" && discountVal > 0) {
        const discountedUnit = unitPrice - (unitPrice / 100) * discountVal;
        const saleTotal = (discountedUnit * qty).toFixed(currency.decimals);
        return (
          <td>
            <span className="money price price-old">{originalTotal}{currency.symbol}</span>
            <span className="money price price-sale">{saleTotal}{currency.symbol}</span>
            <br /><span style={{ color: '#28a745', fontWeight: 'bold', fontSize: '12px' }}>🏷️ {discountVal}% Off {campaignLabel ? `(${campaignLabel})` : ''}</span>
          </td>
        );
      }
    }

    if (elm?.discount_percent && Number(elm.discount_percent) > 0) {
      const itemPrice = unitPrice - (unitPrice / 100 * Number(elm.discount_percent));
      return (
        <td>
          <span className="money price price-old">{originalTotal}{currency.symbol}</span>
          <span className="money price price-sale">{(itemPrice * qty).toFixed(currency.decimals)}{currency.symbol}</span>
          <br /><span style={{ color: '#28a745', fontWeight: 'bold', fontSize: '12px' }}>🏷️ {elm.discount_percent}% Off {elm.campaign ? `(${elm.campaign})` : ''}</span>
        </td>
      );
    } else if (elm?.discount_amount && Number(elm.discount_amount) > 0) {
      const saleTotal = Math.max(0, (unitPrice * qty) - Number(elm.discount_amount)).toFixed(currency.decimals);
      return (
        <td>
          <span className="money price price-old">{originalTotal}{currency.symbol}</span>
          <span className="money price price-sale">{saleTotal}{currency.symbol}</span>
          {elm.campaign && (
            <>
              <br /><span style={{ color: '#28a745', fontWeight: 'bold', fontSize: '12px' }}>🏷️ ({elm.campaign})</span>
            </>
          )}
        </td>
      );
    } else if (elm?.coupon && Number(elm.coupon.value || 0) > 0) {
      const couponValue = Number(elm.coupon.value || 0);
      const discountedUnitPrice =
        elm.coupon.coupon_type === "amount"
          ? Math.max(0, unitPrice - couponValue)
          : unitPrice - (unitPrice / 100 * couponValue);
      const saleTotal = (discountedUnitPrice * qty).toFixed(currency.decimals);
      return (
        <td>
          <span className="money price price-old">{originalTotal}{currency.symbol}</span>
          <span className="money price price-sale">{saleTotal}{currency.symbol}</span>
          {elm.coupon.code && (
            <>
              <br /><span style={{ color: '#28a745', fontWeight: 'bold', fontSize: '12px' }}>🏷️ {elm.coupon.coupon_type === "amount" ? `(${elm.coupon.code.toUpperCase()})` : `${couponValue}% Off (${elm.coupon.code.toUpperCase()})`}</span>
            </>
          )}
        </td>
      );
    } else if (elm?.sale_price && Number(elm.sale_price) > 0 && Number(elm.sale_price) < unitPrice) {
      const itemPrice = Number(elm.sale_price);
      return (
        <td>
          <span className="money price price-old">{originalTotal}{currency.symbol}</span>
          <span className="money price price-sale">{(itemPrice * qty).toFixed(currency.decimals)}{currency.symbol}</span>
        </td>
      );
    } else if (
      appliedCashbackRule &&
      Number(appliedCashbackRule.cashback_percentage || 0) > 0 &&
      !elm.is_gift &&
      !elm.discount &&
      (appliedCashbackRule.product_type === "all" ||
        (appliedCashbackRule.product_ids || []).map(Number).includes(Number(elm.product_id ?? elm.id)))
    ) {
      const pct = Number(appliedCashbackRule.cashback_percentage);
      const itemPrice = unitPrice - (unitPrice / 100) * pct;
      return (
        <td>
          <span className="money price price-old">{originalTotal}{currency.symbol}</span>
          <span className="money price price-sale">{(itemPrice * qty).toFixed(currency.decimals)}{currency.symbol}</span>
          <br /><span style={{ color: '#28a745', fontWeight: 'bold', fontSize: '12px' }}>🏷️ {pct}% Off {appliedCashbackRule.name ? `(${appliedCashbackRule.name})` : ''}</span>
        </td>
      );
    } else {
      const paidItems = (orderDetails?.products || []).filter((p) => !p.is_gift);
      const hasExplicitDiscounts = paidItems.some(
        (p) =>
          p.discount ||
          Number(p.discount_percent) > 0 ||
          Number(p.discount_amount) > 0 ||
          (p.coupon && Number(p.coupon.value) > 0) ||
          (p.sale_price && Number(p.sale_price) > 0 && Number(p.sale_price) < Number(p.price))
      );
      const rawPaidTotal = paidItems.reduce(
        (sum, p) => sum + Number(p.price || 0) * Number(p.qty || p.quantity || 1),
        0
      );
      const orderSubTotal = Number(orderDetails?.sub_total || 0);

      if (!hasExplicitDiscounts && rawPaidTotal > 0 && orderSubTotal > 0 && rawPaidTotal > orderSubTotal) {
        const inferredPct = Number((((rawPaidTotal - orderSubTotal) / rawPaidTotal) * 100).toFixed(2));
        const discountedUnit = unitPrice - (unitPrice / 100) * inferredPct;
        return (
          <td>
            <span className="money price price-old">{originalTotal}{currency.symbol}</span>
            <span className="money price price-sale">{(discountedUnit * qty).toFixed(currency.decimals)}{currency.symbol}</span>
            <br /><span style={{ color: '#28a745', fontWeight: 'bold', fontSize: '12px' }}>🏷️ {inferredPct}% Off</span>
          </td>
        );
      }

      return <td>{originalTotal}{ currency.symbol }</td>;
    }
  };

  return (
    <>
    {Object.keys(orderDetails).length ? <><div className="order-complete">
      <div className="order-complete__message">
        <svg
          width="80"
          height="80"
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="40" cy="40" r="40" fill="#B9A16B" />
          <path
            d="M52.9743 35.7612C52.9743 35.3426 52.8069 34.9241 52.5056 34.6228L50.2288 32.346C49.9275 32.0446 49.5089 31.8772 49.0904 31.8772C48.6719 31.8772 48.2533 32.0446 47.952 32.346L36.9699 43.3449L32.048 38.4062C31.7467 38.1049 31.3281 37.9375 30.9096 37.9375C30.4911 37.9375 30.0725 38.1049 29.7712 38.4062L27.4944 40.683C27.1931 40.9844 27.0257 41.4029 27.0257 41.8214C27.0257 42.24 27.1931 42.6585 27.4944 42.9598L33.5547 49.0201L35.8315 51.2969C36.1328 51.5982 36.5513 51.7656 36.9699 51.7656C37.3884 51.7656 37.8069 51.5982 38.1083 51.2969L40.385 49.0201L52.5056 36.8996C52.8069 36.5982 52.9743 36.1797 52.9743 35.7612Z"
            fill="white"
          />
        </svg>
        <h3>Your order is completed!</h3>
        <p>Thank you. Your order has been received.</p>
      </div>
      <div className="order-info">
        <div className="order-info__item">
          <label>Order Number</label>
          <span>{ orderDetails.order_id }</span>
        </div>
        <div className="order-info__item">
          <label>Date</label>
          {showDate && <span>{new Date().toLocaleDateString()}</span>} 
        </div>
        <div className="order-info__item">
          <label>Total</label>

          <span>{parseFloat(orderDetails.total).toFixed(currency.decimals)}{ currency.symbol }
            (includes { orderDetails.shipping_amount > 0 ? (
                (
                  (parseFloat(shippingServiceCharges[0].price) - parseFloat(shippingServiceCharges[0].price) / (1 + parseFloat(vatTax.percentage / 100))) +
                  (parseFloat(orderDetails.sub_total) - parseFloat(orderDetails.sub_total) / (1 + parseFloat(vatTax.percentage / 100))) +
                  (parseFloat(shippingServiceCharges[1].price) - parseFloat(shippingServiceCharges[1].price) / (1 + parseFloat(vatTax.percentage / 100)))
                ).toFixed(currency.decimals)) : (
                (
                  0 +
                  (parseFloat(orderDetails.sub_total) - parseFloat(orderDetails.sub_total) / (1 + parseFloat(vatTax.percentage / 100))) +
                  (parseFloat(shippingServiceCharges[1].price) - parseFloat(shippingServiceCharges[1].price) / (1 + parseFloat(vatTax.percentage / 100)))
                ).toFixed(currency.decimals)) }{ currency.symbol } VAT)
          </span>
        </div>
        <div className="order-info__item">
          <label>Payment Method</label>
          <span>{ orderDetails.payment_method }</span>
        </div>
      </div>
      <div className="checkout__totals-wrapper">
        <div className="checkout__totals">
          <h3>Order Details</h3>
          <table className="checkout-cart-items">
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>SUBTOTAL</th>
              </tr>
            </thead>
            <tbody>
              {orderDetails?.products?.map((elm, i) => (
                <tr key={i}>
                  <td>
                    {he.decode(elm.name)} x {elm.qty}
                  </td>
                  { subTotalPrice(elm) }
                </tr>
              ))}
            </tbody>
          </table>
          <table className="checkout-totals">
            <tbody>
              <tr>
                <th>SUBTOTAL</th>
                <td>{parseFloat(orderDetails.sub_total).toFixed(currency.decimals)}{ currency.symbol }</td>
              </tr>
              <tr>
                <th>SHIPPING</th>
                <td>{(orderDetails.sub_total).toFixed(currency.decimals) >= 6 ? 'You Got Free Shipping' : `Shipping Cost: ${ shippingServiceCharges[0].price }${ currency.symbol }`}</td>
                {/* <td>{`Shipping Cost: ${ shippingServiceCharges[0].price }${ currency.symbol }`}</td> */}
              </tr>
              {/* <tr>
                <th>SERVICE FEE</th>
                <td>{ shippingServiceCharges[1].price }{ currency.symbol }</td>
              </tr> */}
              <tr>
                <th>TOTAL</th>
                <td>{parseFloat(orderDetails.total).toFixed(currency.decimals)}{ currency.symbol }
                  (includes { orderDetails.shipping_amount > 0 ? (
                    (
                      (parseFloat(shippingServiceCharges[0].price) - parseFloat(shippingServiceCharges[0].price) / (1 + parseFloat(vatTax.percentage / 100))) +
                      (parseFloat(orderDetails.sub_total) - parseFloat(orderDetails.sub_total) / (1 + parseFloat(vatTax.percentage / 100))) +
                      (parseFloat(shippingServiceCharges[1].price) - parseFloat(shippingServiceCharges[1].price) / (1 + parseFloat(vatTax.percentage / 100)))
                    ).toFixed(currency.decimals)) : (
                    (
                      0 +
                      (parseFloat(orderDetails.sub_total) - parseFloat(orderDetails.sub_total) / (1 + parseFloat(vatTax.percentage / 100))) +
                      (parseFloat(shippingServiceCharges[1].price) - parseFloat(shippingServiceCharges[1].price) / (1 + parseFloat(vatTax.percentage / 100)))
                    ).toFixed(currency.decimals)) }{ currency.symbol } VAT)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <a href='/'
          className="btn btn-primary w-100 text-uppercase mb-3"
        >
          Continue Shopping
        </a>
      </div>      
    </div></> :  <a href='/' className="btn btn-primary w-100 text-uppercase mb-3">Continue Shopping</a> }
    </>
  );
}
