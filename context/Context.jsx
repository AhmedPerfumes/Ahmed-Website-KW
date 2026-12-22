"use client";
import { allProducts } from "@/data/products";
import React, { useEffect, useMemo } from "react";
import { useContext, useState, useReducer } from "react";
import { useMenu } from "./MenuContext";
const dataContext = React.createContext();
export const useContextElement = () => {
  return useContext(dataContext);
};

const CART_TZ_OFFSET_HOURS = 3; // Kuwait (UTC+3)

const getRegionalCartTimestamp = () => {
  const nowUtc = new Date();
  const regionalTime = new Date(nowUtc.getTime() + CART_TZ_OFFSET_HOURS * 60 * 60 * 1000);
  return regionalTime.toISOString().slice(0, 19).replace("T", " ");
};

const getCartItemMatchKey = (item) =>
  `${item?.product_id ?? ""}::${Boolean(item?.is_gift)}::${Boolean(item?.is_gift_card)}::${item?.campaign ?? ""}::${item?.type ?? ""}`;

const buildCartQtySnapshot = (products = []) =>
  (Array.isArray(products) ? products : []).map((item) => ({
    uniqueKey: item?.unique_key ?? null,
    matchKey: getCartItemMatchKey(item),
    quantity: Number(item?.quantity || 0),
    added_at: item?.added_at ?? null,
  }));

const stampCartProducts = (nextProducts = [], prevSnapshot = []) => {
  if (!Array.isArray(nextProducts)) return [];
  const snapshot = Array.isArray(prevSnapshot) ? prevSnapshot : [];
  const usedIndices = new Set();
  const nowTimestamp = getRegionalCartTimestamp();

  return nextProducts.map((item) => {
    if (!item || typeof item !== "object") return item;

    let matchIdx = -1;
    if (item.unique_key != null) {
      matchIdx = snapshot.findIndex(
        (entry, idx) => !usedIndices.has(idx) && entry.uniqueKey === item.unique_key
      );
    }
    if (matchIdx === -1) {
      const targetKey = getCartItemMatchKey(item);
      matchIdx = snapshot.findIndex(
        (entry, idx) => !usedIndices.has(idx) && entry.matchKey === targetKey
      );
    }

    if (matchIdx === -1) {
      return { ...item, added_at: nowTimestamp };
    }

    usedIndices.add(matchIdx);
    const prevEntry = snapshot[matchIdx];
    const nextQty = Number(item?.quantity || 0);

    if (nextQty !== prevEntry.quantity) {
      return { ...item, added_at: nowTimestamp };
    }

    const preservedAddedAt = item.added_at ?? prevEntry.added_at;
    if (!preservedAddedAt || item.added_at === preservedAddedAt) {
      return item;
    }
    return { ...item, added_at: preservedAddedAt };
  });
};

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_PRODUCT': {
      const incomingIsGift = Boolean(action.payload.is_gift);
      const existingProduct = state.products.find(
        (p) =>
          p.product_id === action.payload.product_id &&
          Boolean(p.is_gift) === incomingIsGift &&
          p.campaign === action.payload.campaign
      );

      let updatedProducts;

      if (existingProduct) {
        updatedProducts = state.products.map((p) =>
          p.product_id === action.payload.product_id &&
          Boolean(p.is_gift) === incomingIsGift &&
          p.campaign === action.payload.campaign
            ? { ...p, quantity: incomingIsGift ? 1 : (p.quantity || 0) + (action.payload.quantity || 1) }
            : p
        );

        const stampedProducts = stampCartProducts(updatedProducts, state.qtySnapshot);
        return {
          ...state,
          products: stampedProducts,
          qtySnapshot: buildCartQtySnapshot(stampedProducts),
          isProcessing: false,
          toastMeta: action.meta?.toast || null,
        };
      }

      updatedProducts = [
        ...state.products,
        { ...action.payload, quantity: action.payload.quantity || 1 },
      ];

      const stampedProducts = stampCartProducts(updatedProducts, state.qtySnapshot);
      return {
        ...state,
        products: stampedProducts,
        qtySnapshot: buildCartQtySnapshot(stampedProducts),
        isProcessing: false,
        toastMeta: action.meta?.toast || null,
      };
    }
    case 'SET_FOC_GIFT': {
      const nonFocProducts = state.products.filter(
        (p) => !(p?.is_gift && (!p?.type || p.type === 'foc'))
      );
      const focGiftItem = {
        ...action.payload,
        product_qty: action.payload?.product_qty ?? action.payload?.quantity ?? null,
        quantity: 1,
        is_gift: true,
        type: 'foc',
      };
      const stampedProducts = stampCartProducts([...nonFocProducts, focGiftItem], state.qtySnapshot);
      return {
        ...state,
        products: stampedProducts,
        qtySnapshot: buildCartQtySnapshot(stampedProducts),
        isProcessing: false,
      };
    }
    case 'CLEAR_FOC_GIFTS': {
      if (!state.products.some((p) => p?.is_gift && (!p?.type || p.type === 'foc'))) {
        return state;
      }
      const filteredProducts = state.products.filter((p) => !(p?.is_gift && (!p?.type || p.type === 'foc')));
      return {
        ...state,
        products: filteredProducts,
        qtySnapshot: buildCartQtySnapshot(filteredProducts),
        isProcessing: false,
      };
    }
    case 'REMOVE_GIFT': {
      const filteredProducts = state.products.filter(
        (p) =>
          !p.is_gift ||
          (action.payload.productId && p.product_id !== action.payload.productId) ||
          (action.payload.campaign && p.campaign !== action.payload.campaign)
      );
      return {
        ...state,
        products: filteredProducts,
        qtySnapshot: buildCartQtySnapshot(filteredProducts),
        isProcessing: false,
      };
    }
    case 'REMOVE_PRODUCT': {
      const filteredProducts = state.products.filter((p) => !(p.product_id === action.payload.productId && !p.is_gift));
      return {
        ...state,
        products: filteredProducts,
        qtySnapshot: buildCartQtySnapshot(filteredProducts),
        isProcessing: false,
      };
    }
    case 'HYDRATE_PRODUCTS': {
      const hydratedProducts = Array.isArray(action.payload) ? action.payload : [];
      return {
        ...state,
        products: hydratedProducts,
        qtySnapshot: buildCartQtySnapshot(hydratedProducts),
        isProcessing: false,
      };
    }
    case 'SET_PRODUCTS':
    case 'UPDATE_CART': {
      // Ensure payload is an array
      const newProducts = Array.isArray(action.payload) ? action.payload : [];
      const stampedProducts = stampCartProducts(newProducts, state.qtySnapshot);
      return {
        ...state,
        products: stampedProducts,
        qtySnapshot: buildCartQtySnapshot(stampedProducts),
        isProcessing: false,
      };
    }
    case 'SET_PROCESSING':
      return { ...state, isProcessing: action.payload };
    default:
      return state;
  }
};

const isProductDiscountActiveInGST = (discount, currentDateTimeStr) => {
  if (!discount) return false;
  if (discount.start_date && new Date(currentDateTimeStr) < new Date(discount.start_date)) {
    return false;
  }
  if (discount.end_date && new Date(currentDateTimeStr) > new Date(discount.end_date)) {
    return false;
  }
  return true;
};

const isProductInCashbackRule = (rule, product) => {
  if (!rule || !product || product.is_gift) return false;
  const pid = Number(product.product_id ?? product.id);
  if (!Number.isFinite(pid) || pid <= 0) return false;
  const productType = String(rule.product_type || "").trim().toLowerCase();
  if (productType === "all") return true;
  return Array.isArray(rule.product_ids) && rule.product_ids.map(Number).includes(pid);
};

export default function Context({ children }) {
 const [state, dispatch] = useReducer(cartReducer, {
    products: [],
    qtySnapshot: [],
    isProcessing: false,
  });
  const [wishList, setWishList] = useState([]);
  const [quickViewItem, setQuickViewItem] = useState(allProducts[0]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [rawSubtotal, setRawSubtotal] = useState(0);
  const [cashbackRulesContext, setCashbackRulesContext] = useState([]);
  const [isCashbackLoaded, setIsCashbackLoaded] = useState(false);
  const [focThresholds, setFocThresholds] = useState([]);
  const [isFocLoaded, setIsFocLoaded] = useState(false);
  const [isCartHydrated, setIsCartHydrated] = useState(false);
  const [cashbackDiscountAmount, setCashbackDiscountAmount] = useState(0);
  const [appliedCashbackRule, setAppliedCashbackRule] = useState(null);
  const [freeShippingFlag, setFreeShippingFlag] = useState(false);
  const [orderDetails, setOrderDetails] = useState({});
  const [couponDataContext, setCouponDataContext] = useState(null);
  const[promotionsContext, setPromotionsContext] = useState([]);
   const { shippingServiceCharges } = useMenu() ;

  useEffect(() => {
    const fetchCashbackRules = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}api/cashbackRules`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = await response.json();
        setCashbackRulesContext(data.cashbackRules || []);
      } catch (error) {
        console.error("Failed to fetch cashback rules", error);
      } finally {
        setIsCashbackLoaded(true);
      }
    };

    const fetchFocThresholds = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}api/freeGiftProducts`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = await response.json();
        const sorted = Array.isArray(data.thresholds)
          ? [...data.thresholds].sort((a, b) => Number(a.min || 0) - Number(b.min || 0))
          : [];
        setFocThresholds(sorted);
      } catch (error) {
        console.error("Failed to fetch FOC thresholds", error);
      } finally {
        setIsFocLoaded(true);
      }
    };

    const fetchBogoPromotions = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}api/bogoProducts`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = await response.json();
        const validPromotions = (data.bogoProducts || [])
          .filter((promo) => promo.campaign && Array.isArray(promo.buy_products))
          .map((promo) => ({
            ...promo,
            free_products:
              promo.free_products && promo.free_products.length > 0
                ? promo.free_products
                : promo.buy_products,
          }));
        setPromotionsContext((prev) => (prev && prev.length > 0 ? prev : validPromotions));
      } catch (error) {
        console.error("Failed to fetch BOGO promotions", error);
      }
    };

    fetchCashbackRules();
    fetchFocThresholds();
    fetchBogoPromotions();
  }, []);


  // useEffect(() => {
  //   const currentUTC = new Date(); // Current UTC time
  //   const currentGST = new Date(currentUTC.getTime() + (4 * 60 * 60 * 1000)); // Add 4 hours for GST
  //   const current_date_time = currentGST.toISOString().slice(0, 19).replace("T", " ");
  //   const subtotal = cartProducts.reduce((accumulator, product) => {
  //     if(product?.discount) {
  //       if(new Date(current_date_time) >= new Date(product.discount.start_date) && new Date(current_date_time) <= new Date(product.discount.end_date)) {
  //         const discount_price = (product.price - (product.price / 100 * product.discount.value)).toFixed(3);
  //         return accumulator + product.quantity * discount_price;
  //       }
  //     } else if(product?.coupon && !Array.isArray(product.coupon) && couponDataContext != null) {
  //       if(new Date(current_date_time) >= new Date(product.coupon[couponDataContext?.code.toLowerCase()]?.start_date) && new Date(current_date_time) <= new Date(product.coupon[couponDataContext?.code.toLowerCase()]?.end_date) && product.coupon[couponDataContext?.code.toLowerCase()]?.code == couponDataContext?.code.toLowerCase()) {
  //         const coupon_price = (product.price - (product.price / 100 * product.coupon[couponDataContext?.code.toLowerCase()]?.value)).toFixed(3);
  //         return accumulator + product.quantity * coupon_price;
  //       }
  //     } else if(product?.sale_price) {
  //       const sale_price = (product.price - (product.price / 100 * product.sale_price)).toFixed(3);
  //       return accumulator + product.quantity * sale_price;
  //     }
  //     return accumulator + product.quantity * product.price;
  //   }, 0);
  //   setTotalPrice(subtotal);
  //   // setFreeShippingFlag((subtotal).toFixed(3) >= 20 ? true : false);
  // }, [cartProducts, couponDataContext]);

  useEffect(() => {
    const currentUTC = new Date();
    const currentGST = new Date(currentUTC.getTime() + 4 * 60 * 60 * 1000);
    const current_date_time = currentGST.toISOString().slice(0, 19).replace("T", " ");
    
    const isCustomerCoupon = couponDataContext && couponDataContext.type === "customer";
    const isCustomerCouponActive = isCustomerCoupon && (!couponDataContext.start_date || !couponDataContext.end_date || (new Date(current_date_time) >= new Date(couponDataContext.start_date) && new Date(current_date_time) <= new Date(couponDataContext.end_date)));
    
    const subtotal = state.products.reduce((accumulator, product) => {
      console.log('000000000000000product', product);
      const qty = Number(product?.quantity || 0);
      const bogoFreeQty = Number(product?.bogo_free_qty || 0);
      const paidQty = Math.max(0, qty - bogoFreeQty); // BOGO free units don't get charged
      
      const basePrice = Number(product?.price || 0);

      // Skip free gifts entirely in the subtotal
      if (product?.is_gift) return accumulator;
       
      if (paidQty <= 0) return accumulator;

      // 1. Check for Product Specific Discounts
      if (product?.discount) {
        let discounted = basePrice;
        if (
          new Date(current_date_time) >= new Date(product.discount.start_date) &&
          new Date(current_date_time) <= new Date(product.discount.end_date)
        ) {
          if (product.discount.discount_type === 'percent') {
            discounted = basePrice - (basePrice * Number(product.discount.value || 0)) / 100;
          } else if (product.discount.discount_type === 'amount') {
            discounted = product.discount.final_price != null
              ? Number(product.discount.final_price)
              : Math.max(0, basePrice - Number(product.discount.value || 0));
          }
          // Using .toFixed(3) for Oman currency format
          // return accumulator + qty * Number(discounted.toFixed(3));
          return accumulator + paidQty * Number(discounted.toFixed(3));
        }
      }

      // 2. Check for Customer/Global Coupon (if no product discount & not part of a promotion)
      if (isCustomerCouponActive && !product.discount && !promotionsContext.some((promo) => promo.buy_products.some((item) => item.product_id === product.product_id))) {
        const value = Number(couponDataContext?.value || 0);
        let discounted = basePrice; 

        if (couponDataContext.coupon_type === "percent") {
          discounted = basePrice - (basePrice * value) / 100;
        } else if (couponDataContext.coupon_type === "amount") {
          discounted = basePrice - value;
        }

       return accumulator + paidQty * Number(discounted.toFixed(3));
      }

      // Default
      return accumulator + paidQty * basePrice;
    }, 0);

    // 3. Check Cashback / Quantity-based Subtotal Discount
    let totalCashbackDiscount = 0;
    let matchingRule = null;

    if (cashbackRulesContext && cashbackRulesContext.length > 0) {
      for (const rule of cashbackRulesContext) {
        const eligibleItems = state.products.filter((p) =>
          isProductInCashbackRule(rule, p)
        );

        const eligibleQty = eligibleItems.reduce((acc, p) => {
          const bogoFreeQty = Number(p?.bogo_free_qty || 0);
          const paidQty = Math.max(0, Number(p?.quantity || 0) - bogoFreeQty);
          return acc + paidQty;
        }, 0);

        if (eligibleQty >= Number(rule.min_qty || 1) && Number(rule.cashback_percentage || 0) > 0) {
          matchingRule = rule;
          const percent = Number(rule.cashback_percentage);

          // Calculate subtotal of eligible items that do not already have their own active product discount
          const eligibleSubtotal = eligibleItems.reduce((acc, p) => {
            if (isProductDiscountActiveInGST(p.discount, current_date_time)) return acc;
            const bogoFreeQty = Number(p?.bogo_free_qty || 0);
            const paidQty = Math.max(0, Number(p?.quantity || 0) - bogoFreeQty);
            const basePrice = Number(p?.price || 0);
            return acc + paidQty * basePrice;
          }, 0);

          totalCashbackDiscount = Number(((eligibleSubtotal * percent) / 100).toFixed(3));
          break;
        }
      }
    }

    const finalSubtotal = Math.max(0, Number((subtotal - totalCashbackDiscount).toFixed(3)));

    setRawSubtotal(Number(subtotal.toFixed(3)));
    setTotalPrice(finalSubtotal);
    setCashbackDiscountAmount(totalCashbackDiscount);
    setAppliedCashbackRule(matchingRule);
    
    // Oman static free shipping threshold (20) based on your original commented code
    // setFreeShippingFlag(Number(subtotal.toFixed(3)) >= 20);
    const freeShippingThreshold = shippingServiceCharges?.[2]?.price ?? 6;
    setFreeShippingFlag(Number(finalSubtotal.toFixed(3)) >= freeShippingThreshold);
  }, [state.products, couponDataContext, promotionsContext, cashbackRulesContext, shippingServiceCharges]);
  // -----------------------------------------------

  const addProductToQuickView = (product) => {
    setQuickViewItem(product);
  };

  // const addProductToCart = (product) => {
  //   const item = {
  //     ...product,
  //     quantity: 1,
  //   };
  //   setCartProducts((prevCart) => [...prevCart, item]);

  //   document
  //     .getElementById("cartDrawerOverlay")
  //     .classList.add("page-overlay_visible");
  //   document.getElementById("cartDrawer").classList.add("aside_visible");
  // };
  // const isAddedToCartProducts = (id) => {
  //   if (cartProducts.filter((elm) => elm.product_id == id)[0]) {
  //     return true;
  //   }
  //   return false;
  // };
  // 2. DISPATCH TO REDUCER INSTEAD OF setCartProducts
  const addProductToCart = (product) => {
    if (state.isProcessing) return;

    product.quantity = product.quantity || 1;

    dispatch({ type: 'SET_PROCESSING', payload: true });
    dispatch({
      type: 'ADD_PRODUCT',
      payload: product
    });

    // ---- GA4 add_to_cart (TikTok listener maps to ttq AddToCart) ----
    // ---- Meta Pixel AddToCart (explicit — autoConfig is disabled) ----
    try {
      if (!product.is_gift) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: "add_to_cart",
          ecommerce: {
            currency: "KWD",
            value: parseFloat((product.price || 0) * (product.quantity || 1)),
            items: [{
              item_id: product.product_id?.toString(),
              item_name: product.product_name,
              price: parseFloat(product.price || 0),
              quantity: product.quantity || 1,
              item_category: product.category_name || "",
            }],
          },
        });

        if (typeof window.fbq === "function") {
          window.fbq("track", "AddToCart", {
            content_ids: [product.product_id?.toString()],
            content_name: product.product_name,
            content_type: "product",
            value: parseFloat((product.price || 0) * (product.quantity || 1)),
            currency: "KWD",
          });
        }
      }
    } catch (e) { /* tracking errors must never break cart */ }

    document.getElementById("cartDrawerOverlay")?.classList.add("page-overlay_visible");
    document.getElementById("cartDrawer")?.classList.add("aside_visible");
  };


  // 3. SAFE REMOVE GIFT USING REDUCER
  const removeGiftFromCart = (productId = null, campaign = null) => {
    if (state.isProcessing) return;
    dispatch({ type: 'SET_PROCESSING', payload: true });
    dispatch({ type: 'REMOVE_GIFT', payload: { productId, campaign } });
  };

  const setFocGift = (giftProduct) => {
    if (!giftProduct) return;
    dispatch({ type: 'SET_FOC_GIFT', payload: giftProduct });
  };

  const clearFocGifts = () => {
    dispatch({ type: 'CLEAR_FOC_GIFTS' });
  };

  const removeProduct = (productId) => {
    if (state.isProcessing) return;
    dispatch({ type: 'SET_PROCESSING', payload: true });
    dispatch({ type: 'REMOVE_PRODUCT', payload: { productId } });
  };

  // Helper to safely set products from local storage
  const setCartProducts = (productsOrFn) => {
    let newProducts = [];
    if (typeof productsOrFn === 'function') {
      newProducts = productsOrFn(state.products);
    } else {
      newProducts = productsOrFn;
    }
    if (!Array.isArray(newProducts)) return;
    dispatch({ type: 'SET_PRODUCTS', payload: newProducts });
  };

  const isAddedToCartProducts = (id) => {
    return state.products.some((elm) => elm.product_id === id && !elm.is_gift);
  };

  const toggleWishlist = (id) => {
    if (wishList.includes(id)) {
      setWishList((pre) => [...pre.filter((elm) => elm != id)]);
    } else {
      setWishList((pre) => [...pre, id]);
    }
  };
  const isAddedtoWishlist = (id) => {
    if (wishList.includes(id)) {
      return true;
    }
    return false;
  };
  // useEffect(() => {
  //   const items = localStorage.getItem("cartList") && JSON.parse(localStorage.getItem("cartList"));
  //   if (items?.length) {
  //     setCartProducts(items);
  //   }
  // }, []);

  // useEffect(() => {
  //   localStorage.setItem("cartList", JSON.stringify(cartProducts));
  // }, [cartProducts]);
  // useEffect(() => {
  //   const items = JSON.parse(localStorage.getItem("wishlist"));
  //   if (items?.length) {
  //     setWishList(items);
  //   }
  // }, []);

  useEffect(() => {
    try {
      const items = JSON.parse(localStorage.getItem("cartList"));
      if (Array.isArray(items)) {
        dispatch({ type: 'HYDRATE_PRODUCTS', payload: items });
      } else {
        dispatch({ type: 'HYDRATE_PRODUCTS', payload: [] });
      }
    } catch (error) {
      dispatch({ type: 'HYDRATE_PRODUCTS', payload: [] });
    } finally {
      setIsCartHydrated(true);
    }
  }, []);

  // Global FOC auto-sync: add/remove complimentary gift directly in cart based on post-discount totalPrice
  useEffect(() => {
    if (!isCartHydrated || !isCashbackLoaded || !isFocLoaded) return;

    const paidProducts = state.products.filter((p) => !p?.is_gift);
    const giftInCart = state.products.find(
      (p) => p?.is_gift && (!p?.type || p.type === "foc")
    );
    const discountedTotal = Number(totalPrice || 0);

    const activeThreshold = focThresholds.find((threshold) => {
      const min = Number(threshold.min || 0);
      const max =
        threshold.max !== null &&
        threshold.max !== undefined &&
        Number(threshold.max) > 0
          ? Number(threshold.max)
          : null;
      return discountedTotal >= min && (max === null || discountedTotal <= max);
    });

    if (!activeThreshold || paidProducts.length === 0) {
      if (giftInCart) {
        dispatch({ type: "CLEAR_FOC_GIFTS" });
      }
      return;
    }

    if (activeThreshold.gifts?.length === 1) {
      const singleGift = activeThreshold.gifts[0];
      if (!giftInCart || Number(giftInCart.product_id) !== Number(singleGift.product_id)) {
        dispatch({ type: "SET_FOC_GIFT", payload: singleGift });
      }
    } else if (giftInCart) {
      const isValidGift = (activeThreshold.gifts || []).some(
        (gift) => Number(gift.product_id) === Number(giftInCart.product_id)
      );
      if (!isValidGift) {
        dispatch({ type: "CLEAR_FOC_GIFTS" });
      }
    }
  }, [state.products, totalPrice, focThresholds, isCartHydrated, isCashbackLoaded, isFocLoaded]);

  const promoProgress = useMemo(() => {
    const paidProducts = state.products.filter((p) => !p?.is_gift);
    const giftInCart = state.products.find(
      (p) => p?.is_gift && (!p?.type || p.type === "foc")
    );
    const discountedTotal = Number(totalPrice || 0);

    // 1. Free Shipping Progress
    const shippingThreshold = Number(shippingServiceCharges?.[2]?.price ?? 6);
    const shippingUnlocked = paidProducts.length > 0 && discountedTotal >= shippingThreshold;
    const shippingRemaining = Math.max(0, Number((shippingThreshold - discountedTotal).toFixed(3)));
    const shippingPercent =
      paidProducts.length === 0 || shippingThreshold <= 0
        ? 0
        : Math.min(100, (discountedTotal / shippingThreshold) * 100);

    // 2. Quantity Discount Progress (e.g., Buy 2 Get 20% OFF)
    const primaryDiscountRule =
      appliedCashbackRule ||
      cashbackRulesContext.find((r) => Number(r.cashback_percentage || 0) > 0) ||
      null;

    let discountProgress = { hasRule: false };
    if (primaryDiscountRule) {
      const minQty = Math.max(1, Number(primaryDiscountRule.min_qty || 1));
      const eligibleItems = paidProducts.filter((p) =>
        isProductInCashbackRule(primaryDiscountRule, p)
      );
      const eligibleQty = eligibleItems.reduce((acc, p) => {
        const bogoFreeQty = Number(p?.bogo_free_qty || 0);
        return acc + Math.max(0, Number(p?.quantity || 0) - bogoFreeQty);
      }, 0);
      const itemsRemaining = Math.max(0, minQty - eligibleQty);
      const percentage = Number(primaryDiscountRule.cashback_percentage || 0);
      const isUnlocked = paidProducts.length > 0 && eligibleQty >= minQty && percentage > 0;
      const percent = minQty <= 0 ? 0 : Math.min(100, (eligibleQty / minQty) * 100);

      discountProgress = {
        hasRule: percentage > 0,
        ruleName: primaryDiscountRule.name || "",
        minQty,
        eligibleQty,
        itemsRemaining,
        percentage,
        isUnlocked,
        percent,
      };
    }

    // 3. FOC Complimentary Gift Progress (post-discount)
    const activeFocThreshold = focThresholds.find((threshold) => {
      const min = Number(threshold.min || 0);
      const max =
        threshold.max !== null &&
        threshold.max !== undefined &&
        Number(threshold.max) > 0
          ? Number(threshold.max)
          : null;
      return discountedTotal >= min && (max === null || discountedTotal <= max);
    });
    const nextFocThreshold =
      focThresholds.find((threshold) => discountedTotal < Number(threshold.min || 0)) || null;
    const targetFocThreshold = activeFocThreshold || nextFocThreshold || focThresholds[0] || null;

    let focProgress = { hasRule: false };
    if (targetFocThreshold) {
      const minThreshold = Number(targetFocThreshold.min || 0);
      const isUnlocked = paidProducts.length > 0 && Boolean(activeFocThreshold);
      const remaining = isUnlocked
        ? 0
        : Math.max(0, Number((minThreshold - discountedTotal).toFixed(3)));
      const percent =
        paidProducts.length === 0 || minThreshold <= 0
          ? 0
          : isUnlocked
          ? 100
          : Math.min(100, (discountedTotal / minThreshold) * 100);
      const giftProduct =
        giftInCart ||
        (targetFocThreshold.gifts?.length === 1 ? targetFocThreshold.gifts[0] : null);

      focProgress = {
        hasRule: true,
        minThreshold,
        currentTotal: discountedTotal,
        remaining,
        isUnlocked,
        percent,
        giftProduct,
        giftInCart,
        activeThreshold: activeFocThreshold || null,
        nextThreshold: nextFocThreshold || null,
        thresholds: focThresholds,
      };
    }

    return {
      shipping: {
        threshold: shippingThreshold,
        current: discountedTotal,
        remaining: shippingRemaining,
        isUnlocked: shippingUnlocked,
        percent: shippingPercent,
      },
      discount: discountProgress,
      foc: focProgress,
    };
  }, [state.products, totalPrice, shippingServiceCharges, cashbackRulesContext, appliedCashbackRule, focThresholds]);

  useEffect(() => {
    localStorage.setItem("cartList", JSON.stringify(state.products));
  }, [state.products]);



  useEffect(() => {
    localStorage.setItem("wishlist", JSON.stringify(wishList));
  }, [wishList]);

  // const removeGiftFromCart = () => {
  //   const updatedCart = cartProducts.filter((item) => !item.is_gift);
  //   setCartProducts(updatedCart);
  //   localStorage.setItem('cartList', JSON.stringify(updatedCart));
  // };

  const contextElement = {
   cartProducts: state.products,
    setCartProducts,
    totalPrice,
    rawSubtotal,
    addProductToCart,
    isAddedToCartProducts,
    toggleWishlist,
    isAddedtoWishlist,
    quickViewItem,
    wishList,
    setQuickViewItem,
    addProductToQuickView,
    freeShippingFlag,
    setOrderDetails,
    orderDetails,
    couponDataContext,
    setCouponDataContext,
    promotionsContext,      // Added so the app can read active promotions
    setPromotionsContext  ,  // Added so the app can set active promotions
    cashbackRulesContext,
    isCashbackLoaded,
    focThresholds,
    isFocLoaded,
    promoProgress,
    cashbackDiscountAmount,
    appliedCashbackRule,
    removeGiftFromCart,
    setFocGift,
    clearFocGifts
  };
  return (
    <dataContext.Provider value={contextElement}>
      {children}
    </dataContext.Provider>
  );
}
