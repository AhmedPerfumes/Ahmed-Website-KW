import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { useContextElement } from '@/context/Context';
import he from 'he';
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { Discount } from '@mui/icons-material';
import { useUser } from "@/context/UserContext";
import { useMenu } from '@/context/MenuContext';

const swiperOptions = {
  autoplay: false,
  slidesPerView: 6,
  slidesPerGroup: 4,
  effect: "none",
  // loop: true,
  modules: [Pagination, Navigation],
  pagination: {
    el: ".products-pagination",
    type: "bullets",
    clickable: true,
  },
  navigation: {
    nextEl: ".ssn11",
    prevEl: ".ssp11",
  },
  breakpoints: {
    320: {
      slidesPerView: 2,
      slidesPerGroup: 2,
      // spaceBetween: 14,
    },
    768: {
      slidesPerView: 3,
      slidesPerGroup: 3,
      // spaceBetween: 24,
    },
    992: {
      slidesPerView: 4,
      slidesPerGroup: 4,
      // spaceBetween: 30,
    },
  },
};

// Sample gift products (replace with CMS or allProducts data)
// const thresholds = [
//   // {
//   //   min: 250,
//   //   max: 500,
//   //   gifts: [
//   //     {
//   //       product_id: 190,
//   //       product_name: 'Endless',
//   //       price: "0",
//   //       image: 'epdnew/endless-1.jpg',
//   //       is_gift: true,
//   //       discount: null,
//   //       coupon: []
//   //     },
//   //     {
//   //       product_id: 189,
//   //       product_name: 'Sapphire',
//   //       price: "0",
//   //       image: 'epdnew/sapphire.jpg',
//   //       is_gift: true,
//   //       discount: null,
//   //       coupon: []
//   //     },
//   //     {
//   //       product_id: 185,
//   //       product_name: 'Xtasy',
//   //       price: "0",
//   //       image: 'epdnew/xtasy.jpg',
//   //       is_gift: true,
//   //       discount: null,
//   //       coupon: []
//   //     },
//   //     {
//   //       product_id: 194,
//   //       product_name: 'Ruby',
//   //       price: "0",
//   //       image: 'epdnew/ruby.jpg',
//   //       is_gift: true,
//   //       discount: null,
//   //       coupon: []
//   //     },
//   //   ],
//   // },
//   {
//     min: 25,
//     gifts: [
//       // {
//       //   product_id: 182,
//       //   product_name: 'Blue Oud',
//       //   price: "0",
//       //   image: 'epdnew/blu-oud.jpg',
//       //   is_gift: true,
//       //   discount: null
//       // },
//       {
//         product_id: 46,
//         product_name: 'Leather',
//         price: "0",
//         image: 'epdnew/leather.jpg',
//         is_gift: true,
//         discount: null,
//         coupon: []
//       },
//       {
//         product_id: 55,
//         product_name: 'Oud Classic',
//         price: "0",
//         image: 'epdnew/oud-classic.jpg',
//         is_gift: true,
//         discount: null,
//         coupon: []
//       },
    
//       {
//         product_id: 50,
//         product_name: 'Musk Ahmed',
//         price: "0",
//         image: 'epdnew/musk-ahmed.jpg',
//         is_gift: true,
//         discount: null,
//         coupon: []
//       },
//       {
//         product_id: 63,
//         product_name: 'Saif',
//         price: "0",
//         image: 'epdnew/saif.jpg',
//         is_gift: true,
//         discount: null,
//         coupon: []
//       },
   
//       {
//         product_id: 35,
//         product_name: 'Zuraique',
//         price: "0",
//         image: 'epdnew/zuraique.jpg',
//         is_gift: true,
//         discount: null,
//         coupon: []
//       },
//       {
//         product_id: 192,
//         product_name: 'Sage',
//         price: "0",
//         image: 'epdnew/sage-1.jpg',
//         is_gift: true,
//         discount: null,
//         coupon: []
//       },
//       {
//         product_id: 248,
//         product_name: 'Tanuf',
//         price: "0",
//         image: 'epdnew/tanuf-1.jpg',
//         is_gift: true,
//         discount: null,
//         coupon: []

//       },
//       {
//         product_id: 66,
//         product_name: 'Sheukh',
//         price: "0",
//         image: 'epdnew/sheukh.jpg',
//         is_gift: true,
//         discount: null,
//         coupon: []
//       },
//     ],
//   },
// ];

const FreeGiftFeature = ({ couponData }) => {
  const {
    cartProducts,
    totalPrice,
    isCashbackLoaded,
    setFocGift,
    clearFocGifts,
  } = useContextElement();
  const [selectedGift, setSelectedGift] = useState(null);
  const [thresholds, setThresholds] = useState([]);
  const [loading, setLoading] = useState(true);

  const { currency } = useMenu();

  // Paid products in cart (excluding gifts)
  const paidProducts = cartProducts.filter((item) => !item.is_gift);

  // FOC threshold is evaluated AFTER all discounts (totalPrice in Context already reflects
  // product discounts, BOGO free units, coupons, and Buy 2 Get 20% OFF / cashback discounts).
  const discountedOrderTotal = Number(totalPrice || 0);

  // Active threshold based on post-discount order total
  const activeThreshold = thresholds.find((threshold) => {
    const min = Number(threshold.min || 0);
    const max =
      threshold.max !== null && threshold.max !== undefined && Number(threshold.max) > 0
        ? Number(threshold.max)
        : null;
    return discountedOrderTotal >= min && (max === null || discountedOrderTotal <= max);
  });

  // Every time user lands on Checkout: clear any existing FOC gift, fetch fresh thresholds,
  // and remove FOC gift automatically when leaving (unmounting) Checkout.
  useEffect(() => {
    clearFocGifts();
    setSelectedGift(null);

    let isMounted = true;
    const fetchThresholds = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}api/freeGiftProducts`, {
          cache: 'no-store',
        });
        if (!response.ok) throw new Error("Failed to fetch thresholds");

        const data = await response.json();
        if (isMounted) {
          setThresholds(Array.isArray(data.thresholds) ? data.thresholds : []);
        }
      } catch (error) {
        if (isMounted) {
          setThresholds([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchThresholds();

    return () => {
      isMounted = false;
      clearFocGifts();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle gift selection without opening CartDrawer overlay on Checkout
  const handleGiftSelect = (product) => {
    if (!product) return;
    setFocGift({
      ...product,
      quantity: 1,
      is_gift: true,
      type: 'foc',
      campaign: product.campaign,
    });
    setSelectedGift(product.product_id);
  };

  // Synchronize FOC gift in cart once both FOC thresholds and discount rules have loaded
  useEffect(() => {
    if (loading || !isCashbackLoaded) return;

    const giftInCart = cartProducts.find((item) => item?.is_gift && (!item?.type || item.type === 'foc'));

    if (!activeThreshold || paidProducts.length === 0) {
      if (giftInCart) {
        clearFocGifts();
      }
      if (selectedGift !== null) {
        setSelectedGift(null);
      }
      return;
    }

    if (activeThreshold.gifts?.length === 1) {
      // Single gift: auto-add if not already in cart
      const singleGift = activeThreshold.gifts[0];
      if (!giftInCart || Number(giftInCart.product_id) !== Number(singleGift.product_id)) {
        handleGiftSelect(singleGift);
      } else if (Number(giftInCart.product_id) !== Number(selectedGift)) {
        setSelectedGift(giftInCart.product_id);
      }
    } else if (giftInCart) {
      // Multiple gifts: ensure the gift in cart is valid for the current threshold
      const isValidGift = (activeThreshold.gifts || []).some(
        (gift) => Number(gift.product_id) === Number(giftInCart.product_id)
      );
      if (!isValidGift) {
        clearFocGifts();
        setSelectedGift(null);
      } else if (Number(giftInCart.product_id) !== Number(selectedGift)) {
        setSelectedGift(giftInCart.product_id);
      }
    } else if (selectedGift !== null) {
      setSelectedGift(null);
    }
  }, [activeThreshold, cartProducts, selectedGift, loading, isCashbackLoaded]); // eslint-disable-line react-hooks/exhaustive-deps

  // Calculate next threshold message using post-discount total
  const getNextThresholdMessage = () => {
    if (activeThreshold) {
      return null;
    }
    const nextThreshold = thresholds.find(
      (threshold) => discountedOrderTotal < Number(threshold.min || 0)
    );
    if (nextThreshold) {
      const decimals = currency?.decimals ?? 3;
      const symbol = currency?.symbol ? currency.symbol.trim() : 'KWD';
      const remaining = Math.max(0, Number(nextThreshold.min) - discountedOrderTotal).toFixed(decimals);
      const singleGiftName =
        nextThreshold.gifts?.length === 1 && nextThreshold.gifts[0]?.product_name
          ? he.decode(nextThreshold.gifts[0].product_name)
          : null;

      return (
        <span className='t-subtitle' style={{ color:'#198754',fontSize: '18px', lineHeight: '1.5rem',textAlign: 'center' }}>
          {singleGiftName
            ? `Add ${remaining} ${symbol} more to get your FREE ${singleGiftName}!`
            : `Add ${remaining} ${symbol} more to unlock a free gift!`}
        </span>
      );
    }
    return null;
  };

  if (paidProducts.length === 0) return null;

  if (loading || !isCashbackLoaded) return <></>;

  return (
    <div className="my-4 px-4">
      {activeThreshold ? (
        <div>
          {activeThreshold.gifts.length === 1 ? (
            // Render single gift card
            <h4 className="font-bold mb-4">
              <span className='t-subtitle' style={{ color:'#198754',fontSize: '18px', lineHeight: '1.5rem',textAlign: 'center' }}>
                {thresholds.length > 0 && activeThreshold.name} :- You've Earned a Free Gift!
              </span>
            </h4>
          ) : (
            // Render Swiper for multiple gifts
            <>
              <h4 className="font-bold mb-4">
                <span className='t-subtitle' style={{ color:'#198754',fontSize: '18px', lineHeight: '1.5rem',textAlign: 'center' }}>
                  {thresholds.length > 0 && activeThreshold.name} :- You've Earned a Free Gift – Choose 1 Perfume From Below!
                </span>
              </h4>
              <Swiper
                {...swiperOptions}
                className="swiper-container js-swiper-slider"
                data-settings=""
              >
                {activeThreshold.gifts.map((product, i) => (
                  <SwiperSlide key={i} className="swiper-slide product-card">
                    <div className="pc__img-wrapper">
                      <Image
                        src={`${process.env.NEXT_PUBLIC_API_URL}storage/${product.image}`}
                        alt={he.decode(product.product_name)}
                        width="330"
                        height="400"
                        className="pc__img"
                        loading="lazy"
                      />
                      <button
                        onClick={() => {
                          // console.log('Button clicked for:', product.product_id);
                          handleGiftSelect(product);
                        }}
                        className={`pc__atc btn anim_appear-bottom btn position-absolute border-0 text-uppercase fw-medium js-add-cart js-open-aside ${
                          selectedGift === product.product_id
                            ? 'bg-blue-500'
                            : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                        }`}
                        disabled={selectedGift === product.product_id}
                        aria-label={`Select ${he.decode(product.product_name)} as free gift`}
                        key={product.product_id}
                      >
                        {selectedGift === product.product_id ? 'Already Selected' : 'Select Gift'}
                      </button>
                    </div>
                    <div className="pc__info position-relative">
                      <h3 className="pc__title">{he.decode(product.product_name)}</h3>
                      <p className="pc__category">Free!</p>
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
              <div className="products-carousel__prev ssp11 position-absolute">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M22 12H2M2 12L8 6M2 12L8 18"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="products-carousel__next ssn11 position-absolute">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M2 12H22M22 12L16 6M22 12L16 18"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="products-pagination mt-4 text-center js-products-pagination"></div>
            </>
          )}
        </div>
      ) : (
        <p className="text-lg">{getNextThresholdMessage()}</p>
      )}
    </div>
  );
};

export default FreeGiftFeature;