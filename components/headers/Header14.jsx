"use client";
import Link from "next/link";
import CartLength from "./components/CartLength";
import Nav from "./components/Nav";
import { openCart } from "@/utlis/openCart";
import User from "./components/User";
import { currencyOptions, languageOptions2 } from "@/data/footer";
import { slideData1000 } from "@/data/heroslides";
import { Autoplay, EffectFade, Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { useRef, useState, useEffect } from "react";
// import { usePathname } from "next/navigation";
import { FiLogOut } from "react-icons/fi";
import { IoLocationOutline } from "react-icons/io5";
// import { useRouter } from 'next/navigation';
import { useMenu } from "../../context/MenuContext";
import { useUser } from "../../context/UserContext";
import { useLocale, useTranslations } from "next-intl";
import { useRouter, usePathname } from "../../i18n/routing";
import Image from "next/image";

export default function Header14() {
    const [scrollDirection, setScrollDirection] = useState("down");
    const locale = useLocale();
    // console.log(locale);
    const t = useTranslations();

    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [isHeaderOpen, setIsHeaderOpen] = useState(false);
    const containerRef = useRef(null);
    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY;

            if (currentScrollY > 250) {
                if (currentScrollY > lastScrollY.current) {
                    // Scrolling down
                    setScrollDirection("down");
                } else {
                    // Scrolling up
                    setScrollDirection("up");
                }
            } else {
                // Below 250px
                setScrollDirection("down");
            }

            lastScrollY.current = currentScrollY;
        };
        const lastScrollY = { current: window.scrollY };

        // Add scroll event listener
        window.addEventListener("scroll", handleScroll);

        // Cleanup: remove event listener when component unmounts
        return () => {
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);

    const router = useRouter();
    const pathname = usePathname();

    const [searchKeyWord, setSearchKeyWord] = useState("");

    const handleChange = (event) => {
        setSearchKeyWord(event.target.value);
    };

    const handleLogout = (e) => {
        e.preventDefault();
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/";
    };

    const handleLangChange = (e) => {
        // console.log(pathname, e.target.value);
        router.push(pathname, { locale: e.target.value });
    };

    //  const pathname = usePathname();

    const { isLoggedIn } = useUser();

    const {
        categoriesSubCategories,
        isLoading: isMenuLoading,
        error,
    } = useMenu();

    if (isMenuLoading) {
        return <div></div>;
    }
    if (error) {
        return <div>{error}</div>;
    }

    const swiperOptions = {
        autoplay: {
            delay: 5000,
        },
        modules: [Autoplay, Navigation, EffectFade],
        pagination: false,
        slidesPerView: 1,
        effect: "fade",
        fadeEffect: {
            crossFade: true,
        },
        loop: true,
    };

    //Inline style for transitions
    const headerStyle = {
        transition: "max-height 0.8s ease-in-out, opacity 0.5s ease-in-out",
        overflow: isHeaderOpen ? "visible" : "hidden",
        maxHeight: isHeaderOpen ? "1000px" : "0",
        opacity: isHeaderOpen ? 1 : 1,
    };

    const onSearch = (event) => {
        event.preventDefault();
        window.location.href = `/${locale}/shop?q=${removeSpecialCharactersAndAmp(
            searchKeyWord
        )
            .split(" ")
            .join("-")}`;
    };

    // "WARNING: If you change this logic, update the corresponding PHP/JS file."
    function removeSpecialCharactersAndAmp(str) {
        // Remove the specific word "&amp;"
        let cleanedStr = str.replace(/&amp;/g, "");

        // Remove all special characters
        cleanedStr = cleanedStr.replace(/[^\w\s-]/g, "");

        // Replace multiple spaces with a single space and trim
        cleanedStr = cleanedStr.replace(/\s+/g, " ").trim();

        return cleanedStr;
    }

    return (
        <>
            <header
                id="header"
                className={
                    pathname == "/"
                       ? `header header_sticky bg-white ${scrollDirection == "up"
                            ? "header_sticky-active"
                            : "position-relative"
                        } `
                        : "header header_sticky position-sticky w-100 bg-white"
                }
                style={pathname == "/" ? {} : {}}
            >
                <Swiper
                    className="swiper-container js-swiper-slider slideshow type4 slideshow-navigation-white-sm swiper-container-fade swiper-container-initialized swiper-container-horizontal swiper-container-pointer-events bg-black"
                    {...swiperOptions}
                    style={{ height: "3rem" }}
                >
                    {slideData1000.map((elm, i) => (
                        <SwiperSlide
                            key={i}
                            style={{
                                textTransform: "uppercase",
                                fontSize: "12px",
                            }}
                            className="swiper-slide text-center"
                        >
                            <div className="slideshow-text container position-absolute start-50 top-50 translate-middle">
                                <Link
                                    href="#"
                                    className="animate animate_fade animate_btt animate_delay-5 lh-2rem text-white"
                                >
                                    {t(
                                        elm.description
                                            .split(" ")
                                            .slice(0, 13)
                                            .join(" ")
                                    )}
                                </Link>
                            </div>
                        </SwiperSlide>
                    ))}
                </Swiper>

                <div
                    ref={containerRef}
                      className={`header-tools__item hover-container ${isPopupOpen ? "js-content_visible" : ""
                        }`}
                >
                    <div className="search-popup js-hidden-content">
                        <form
                            onSubmit={onSearch}
                            className="search-field container"
                        >
                            <p className="text-uppercase text-secondary fw-medium mb-4">
                                {t("title")}
                            </p>
                            <div className="position-relative">
                                <input
                                    className="search-field__input search-popup__input w-100 fw-medium"
                                    type="text"
                                    name="search-keyword"
                                    placeholder={t("Search Products")}
                                    value={searchKeyWord}
                                    onChange={handleChange}
                                />
                                <button
                                    className="btn-icon search-popup__submit"
                                    type="submit"
                                >
                                    <svg
                                        className="d-block"
                                        width="20"
                                        height="20"
                                        viewBox="0 0 20 20"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <use href="#icon_search" />
                                    </svg>
                                </button>
                                <button
                                    className="btn-icon btn-close-lg search-popup__reset"
                                    type="reset"
                                ></button>
                            </div>

                            <div className="search-popup__results">
                                <div className="sub-menu search-suggestion">
                                    <h6 className="sub-menu__title fs-base">
                                        {t("Quicklinks")}
                                    </h6>
                                   <ul className="sub-menu__list list-unstyled p-0 m-0 w-100">
                                        <li className="sub-menu__item">
                                            <Link
                                                href={`/${locale}/shop/perfumes/oriental-fragrance/zumar`}
                                                className="menu-link menu-link_us-s"
                                            >
                                                {t("Zumar")}
                                            </Link>
                                        </li>
                                        <li className="sub-menu__item">
                                            <Link
                                                href={`/${locale}/shop/perfumes/oriental-fragrance/marj`}
                                                className="menu-link menu-link_us-s"
                                            >
                                                {t("Marj")}
                                            </Link>
                                        </li>
                                        <li className="sub-menu__item">
                                            <Link
                                                href={`/${locale}/shop/perfumes/occidental-fragrance/oud-roses`}
                                                className="menu-link menu-link_us-s"
                                            >
                                                {t("Oud & Roses")}
                                            </Link>
                                        </li>
                                        <li className="sub-menu__item">
                                            <Link
                                                href={`/${locale}/shop/perfumes/oriental-fragrance/bin-shaikh`}
                                                className="menu-link menu-link_us-s"
                                            >
                                                {t("Bin Shaikh")}
                                            </Link>
                                        </li>
                                        {/* <li className="sub-menu__item">
                      <a href="/shop/perfumes/oriental-fragrance/oud-&-roses" className="menu-link menu-link_us-s">
                        Oud &amp; Roses
                      </a>
                    </li> */}
                                    </ul>
                                </div>
                                <div className="search-result row row-cols-5"></div>
                            </div>
                        </form>
                    </div>
                </div>

                <div className="header-desk_type_8">
                    <div className="header-middle">
                        <div className="container-fluid d-flex align-items-center my-2 px-5">
                            <div className="flex-1 d-flex align-items-center gap-3">
                                <div className="heeader-top__right flex-1 d-flex gap-1">
                                    <select
                                        className="form-select form-select-sm bg-transparent color-black"
                                        name="store-currency"
                                        onChange={(e) =>
                                            window.open(
                                                e.target.value,
                                                "_blank"
                                            )
                                        }
                                    >
                                        {currencyOptions.map(
                                            (option, index) => (
                                                <option
                                                    key={index}
                                                    className="footer-select__option"
                                                    value={option.link}
                                                >
                                                    {option.text}
                                                </option>
                                            )
                                        )}
                                    </select>

                                    <select
                                        className="form-select form-select-sm bg-transparent color-black"
                                        name="store-language"
                                        value={locale}
                                        onChange={handleLangChange}
                                    >
                                        {languageOptions2.map(
                                            (option, index) => (
                                                <option
                                                    key={index}
                                                    value={option.value}
                                                >
                                                    {option.text}
                                                </option>
                                            )
                                        )}
                                    </select>
                                </div>
                            </div>
                            <div className="logo">
                                <Link href="/">
                                    <Image
                                        loading="eager"
                                        src="/assets/images/logo/Desktop.svg"
                                        width="100"
                                        height="100"
                                        alt="Ahmed Al Maghribi"
                                    />
                                </Link>
                            </div>
                            <div className="header-tools d-flex align-items-center flex-1 justify-content-end me-2">
                                <div className="header-search search-field d-none d-lg-flex  mx-4">
                                    <form onSubmit={onSearch}>
                                        <input
                                            className="header-search__input w-100"
                                            type="text"
                                            name="search-keyword"
                                            placeholder={t("Search Products")}
                                            onClick={() =>
                                                setIsPopupOpen((pre) => !pre)
                                            }
                                            value={searchKeyWord}
                                            onChange={handleChange}
                                        />
                                    </form>
                                </div>

                                {/* <div className="header-tools__item hover-container">
                                    {!isLoggedIn ? (
                                        <Link
                                            className="js-open-aside"
                                            href="#"
                                        >
                                            <User />
                                        </Link>
                                    ) : (
                                        <Link href="#" onClick={handleLogout}>
                                            <FiLogOut size={20} />
                                        </Link>
                                    )}
                                </div> */}

                                <Link className="header-tools__item" href={`/${locale}/store-locator`}>
                                    <IoLocationOutline size={20} />
                                </Link>

                                <a
                                    onClick={() => openCart()}
                                    className="header-tools__item header-tools__cart js-open-aside"
                                >
                                    <svg
                                        className="d-block"
                                        width="20"
                                        height="20"
                                        viewBox="0 0 20 20"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <use href="#icon_cart" />
                                    </svg>
                                    <span className="cart-amount d-block position-absolute js-cart-items-count">
                                        <CartLength />
                                    </span>
                                </a>
                            </div>
                        </div>
                    </div>

                    <div className="header-bottom">
                        <div className="container">
                            <nav className="navigation w-100 d-flex align-items-center justify-content-center py-2">
                                <ul className="navigation__list list-unstyled d-flex my-1">
                                    <Nav
                                        categoriesSubCategories={
                                            categoriesSubCategories
                                        }
                                    />
                                </ul>
                            </nav>
                        </div>
                    </div>
                </div>
            </header>
        </>
    );
}