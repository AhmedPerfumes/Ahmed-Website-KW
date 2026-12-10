"use client";

import { useContextElement } from "@/context/Context";
import he from 'he';
import { useState, useEffect } from 'react';
import { useMenu } from '@/context/MenuContext';
import Pagination1 from "../common/Pagination1";

export default function OrderPaymentCompleted({ orderDetails }) {
  const { isLoading: isMenuLoading, error: isMenuError, currency } = useMenu();
  const { setCartProducts } = useContextElement();
  const [showDate, setShowDate] = useState(false);

  // useEffect(() => {
  //   setShowDate(true);
  //   localStorage.setItem('cartList', []);
  //   setCartProducts([]);
  // }, []);

  useEffect(() => {
    if (orderDetails?.payment_status === "completed") {
      // Clear cart only after payment completed
      if (orderDetails && orderDetails.id) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: "purchase",
          ecommerce: {
            transaction_id: orderDetails.order_id, // unique order ID
            affiliation: "Ahmed Al Maghribi Perfumes Online Kuwait",
            value: parseFloat(orderDetails.total), // order total (after discounts, including shipping/tax)
            currency: currency?.code || "KWD",
            items: orderDetails.products.map((item) => ({
              item_id: item.product_id?.toString(), // or SKU if available
              item_name: he.decode(item.product_name),
              price: parseFloat(item.price),
              quantity: item.qty,
            })),
          },
        }); 
        // ---- TikTok Pixel ----
        // window.ttq?.track("CompletePayment", {
        //   contents: orderDetails.products.map((item) => ({
        //       content_id: item.product_id?.toString(),
        //       content_type: "product",
        //       content_name: he.decode(item.product_name),
        //     })),
        //     value: parseFloat(orderDetails.total),
        //     currency: currency?.code || "KWD",
        // });
      }
    }
    localStorage.removeItem("cartList");
    setCartProducts([]);
  }, [orderDetails]);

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
      const saleTotal =
        elm?.gross_amount != null
          ? Number(elm.gross_amount).toFixed(currency.decimals)
          : Math.max(0, (unitPrice * qty) - Number(elm.discount_amount)).toFixed(currency.decimals);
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
    } else {
      return <td>{originalTotal}{ currency.symbol }</td>;
    }
  };

  if (isMenuLoading) {
    return <div><Pagination1 /></div>;
  }
  if (isMenuError) {
    return <div>{ isMenuError }</div>;
  }

  return (
    <>
    {orderDetails.order_id ? <><div className="order-complete">
      <div className="order-complete__message">
        {orderDetails.payment_status != 'failed' && <svg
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
        </svg>}
        {orderDetails.payment_status != 'failed' ? <h3>Your order is completed!</h3> : <h3>Your order is failed!</h3>}
        {orderDetails.payment_status != 'failed' && <p>Thank you. Your order has been received.</p>}
      </div>
      {orderDetails.payment_status != 'failed' ? <>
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

          <span>{orderDetails.total}{ currency.symbol }
            {/* (includes { orderDetails.tax_amount }{ currency.symbol } VAT) */}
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
                    {he.decode(elm.product_name)} x {elm.qty}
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
                <td>{orderDetails.sub_total}{ currency.symbol }</td>
              </tr>
              <tr>
                <th>SHIPPING</th>
                <td>{orderDetails.sub_total >= 6 ? 'You Got Free Shipping' : `Shipping Cost: ${ (orderDetails.shipping_amount * 1).toFixed(currency.decimals) }${ currency.symbol }`}</td>
                {/* <td>{`Shipping Cost: ${ (orderDetails.shipping_amount * 1).toFixed(currency.decimals) }${ currency.symbol }`}</td> */}
              </tr>
              {/* <tr>
                <th>SERVICE FEE</th>
                <td>{ (orderDetails.service_amount * 1).toFixed(currency.decimals) }{ currency.symbol }</td>
              </tr> */}
              <tr>
                <th>TOTAL</th>
                <td>{orderDetails.total}{ currency.symbol }
                  {/* (includes { orderDetails.tax_amount }{ currency.symbol } VAT) */}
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
      </div></> : <a href='/' className="btn btn-primary w-100 text-uppercase mb-3">Continue Shopping</a>
      } 
    </div></> :  <a href='/' className="btn btn-primary w-100 text-uppercase mb-3">Continue Shopping</a> }
    </>
  );
}
