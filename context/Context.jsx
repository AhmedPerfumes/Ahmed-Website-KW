"use client";
import { allProducts } from "@/data/products";
import React, { useEffect } from "react";
import { useContext, useState,useReducer } from "react";
import { usePathname } from "next/navigation";
import { useMenu } from "./MenuContext";
const dataContext = React.createContext();
export const useContextElement = () => {
  return useContext(dataContext);
};

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_PRODUCT': {
      const existingProduct = state.products.find(
        (p) =>
          p.product_id === action.payload.product_id &&
          p.campaign === action.payload.campaign
      );

      let updatedProducts;

      if (existingProduct) {
        updatedProducts = state.products.map((p) =>
          p.product_id === action.payload.product_id &&
          p.campaign === action.payload.campaign
            ? { ...p, quantity: (p.quantity || 0) + (action.payload.quantity || 1) }
            : p
        );

        return {
          ...state,
          products: updatedProducts,
          isProcessing: false,
          toastMeta: action.meta?.toast || null,
        };
      }

      updatedProducts = [
        ...state.products,
        { ...action.payload, quantity: action.payload.quantity || 1 },
      ];

      return {
        ...state,
        products: updatedProducts,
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
        quantity: 1,
        is_gift: true,
        type: 'foc',
      };
      return {
        ...state,
        products: [...nonFocProducts, focGiftItem],
        isProcessing: false,
      };
    }
    case 'CLEAR_FOC_GIFTS': {
      if (!state.products.some((p) => p?.is_gift && (!p?.type || p.type === 'foc'))) {
        return state;
      }
      return {
        ...state,
        products: state.products.filter((p) => !(p?.is_gift && (!p?.type || p.type === 'foc'))),
        isProcessing: false,
      };
    }
    case 'REMOVE_GIFT':
      return {
        ...state,
        products: state.products.filter(
          (p) =>
            !p.is_gift ||
            (action.payload.productId && p.product_id !== action.payload.productId) ||
            (action.payload.campaign && p.campaign !== action.payload.campaign)
        ),
        isProcessing: false,
      };
    case 'REMOVE_PRODUCT':
      return {
        ...state,
        products: state.products.filter((p) => p.product_id !== action.payload.productId),
        isProcessing: false,
      };
    case 'SET_PRODUCTS':
      // Ensure payload is an array
      const newProducts = Array.isArray(action.payload) ? action.payload : [];
      return { ...state, products: newProducts, isProcessing: false };
    case 'SET_PROCESSING':
      return { ...state, isProcessing: action.payload };
    default:
      return state;
  }
};

export default function Context({ children }) {
 const [state, dispatch] = useReducer(cartReducer, {
    products: [],
    isProcessing: false,
  });
  const [wishList, setWishList] = useState([]);
  const [quickViewItem, setQuickViewItem] = useState(allProducts[0]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [rawSubtotal, setRawSubtotal] = useState(0);
  const [cashbackRulesContext, setCashbackRulesContext] = useState([]);
  const [isCashbackLoaded, setIsCashbackLoaded] = useState(false);
  const [cashbackDiscountAmount, setCashbackDiscountAmount] = useState(0);
  const [appliedCashbackRule, setAppliedCashbackRule] = useState(null);
  const [freeShippingFlag, setFreeShippingFlag] = useState(false);
  const [orderDetails, setOrderDetails] = useState({});
  const [couponDataContext, setCouponDataContext] = useState(null);
  const[promotionsContext, setPromotionsContext] = useState([]);
  const pathname = usePathname();
   const { shippingServiceCharges } = useMenu() ;

  useEffect(() => {
    const fetchCashbackRules = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}api/cashbackRules`);
        if (!response.ok) return;
        const data = await response.json();
        setCashbackRulesContext(data.cashbackRules || []);
      } catch (error) {
        console.error("Failed to fetch cashback rules", error);
      } finally {
        setIsCashbackLoaded(true);
      }
    };
    fetchCashbackRules();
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
        const eligibleItems = state.products.filter((p) => {
          if (p.is_gift) return false;
          if (rule.product_type === 'group') {
            return (rule.product_ids || []).map(Number).includes(Number(p.product_id));
          }
          return true; // 'all'
        });

        const eligibleQty = eligibleItems.reduce((acc, p) => {
          const bogoFreeQty = Number(p?.bogo_free_qty || 0);
          const paidQty = Math.max(0, Number(p?.quantity || 0) - bogoFreeQty);
          return acc + paidQty;
        }, 0);

        if (eligibleQty >= Number(rule.min_qty || 1) && Number(rule.cashback_percentage || 0) > 0) {
          matchingRule = rule;
          const percent = Number(rule.cashback_percentage);

          // Calculate subtotal of eligible items that do not have individual discounts
          const eligibleSubtotal = eligibleItems.reduce((acc, p) => {
            if (p.discount) return acc;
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
        const isCheckoutRoute =
          typeof window !== "undefined" &&
          window.location.pathname.includes("/shop-checkout");
        const sanitizedItems = isCheckoutRoute
          ? items
          : items.filter((item) => !(item?.is_gift && (!item?.type || item.type === "foc")));
        dispatch({ type: 'SET_PRODUCTS', payload: sanitizedItems });
      } else {
        dispatch({ type: 'SET_PRODUCTS', payload: [] });
      }
    } catch (error) {
      dispatch({ type: 'SET_PRODUCTS', payload: [] });
    }
  }, []);

  // Ensure FOC products are removed whenever the user is outside the checkout page
  useEffect(() => {
    const isCheckoutPage = pathname?.includes("/shop-checkout");
    if (!isCheckoutPage && state.products.some((p) => p?.is_gift && (!p?.type || p.type === "foc"))) {
      dispatch({ type: "CLEAR_FOC_GIFTS" });
    }
  }, [pathname, state.products]);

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
