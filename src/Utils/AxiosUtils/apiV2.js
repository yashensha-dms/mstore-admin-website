import axios from "axios";
import Cookies from "js-cookie";
import getCookie from "../CustomFunctions/GetCookie";

// Labm API v2 (apiv2.labm.in): group deals, sellers, deal orders.
// Set API_V2_URL in next.config.js.

const baseURL = process.env.API_V2_URL;

// Admin pages: send the same Laravel login token the rest of the admin uses
export const v2 = axios.create({ baseURL, headers: { Accept: "application/json" } });
v2.interceptors.request.use((config) => {
  const token = getCookie("uat");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Seller portal: its own login, stored in the "lsat" cookie
export const SELLER_COOKIE = "lsat";
export const sellerApi = axios.create({ baseURL, headers: { Accept: "application/json" } });
sellerApi.interceptors.request.use((config) => {
  const token = Cookies.get(SELLER_COOKIE);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
sellerApi.interceptors.response.use(
  (r) => r,
  (error) => {
    // Session ended (password changed, store suspended…): back to the login page
    if (error?.response?.status === 401 && typeof window !== "undefined" && !window.location.pathname.includes("/seller-portal/login")) {
      Cookies.remove(SELLER_COOKIE);
      const lng = window.location.pathname.split("/")[2] || "en";
      window.location.href = `${window.location.pathname.split(`/${lng}/`)[0]}/${lng}/seller-portal/login`;
    }
    return Promise.reject(error);
  }
);

// Laravel catalogue without the admin's store scoping (used by the seller portal)
export const catalogue = axios.create({ baseURL: process.env.API_PROD_URL, headers: { Accept: "application/json" } });

// Readable error text from an apiv2 response
export const v2Message = (error, fallback = "Something went wrong. Please try again.") => {
  if (!error?.response) return "Can't reach the Labm v2 server. Check your connection and try again.";
  return error.response.data?.error?.message || fallback;
};

// Per-field errors from apiv2 validation ({ fields: { name: "…" } })
export const v2FieldErrors = (error) => error?.response?.data?.error?.details?.fields || {};
