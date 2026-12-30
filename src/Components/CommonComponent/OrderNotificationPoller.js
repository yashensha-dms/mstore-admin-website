"use client";
import React, { useEffect, useRef } from "react";
import { useCookies } from "react-cookie";
import Cookies from "js-cookie";
import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import request from "../../Utils/AxiosUtils";
import { OrderAPI, NotificationsAPI, BadgeApi } from "../../Utils/AxiosUtils/API";
import { isAudioReady, playNotificationSound, unlockAudioContext } from "../../Utils/CustomFunctions/PlayNotificationSound";
import { loadSeenOrderIds, pickNewOrders, saveSeenOrderIds } from "../../Utils/CustomFunctions/NewOrderTracker";

// Primary brand color
const PRIMARY = "#172B4D";

// Same store ids as the header's store switcher
const STORE_NAMES = { 3: "Grocery", 4: "Food Zone", 5: "Jewellery" };
const LOCKED_TOAST = "order-alarm-locked";
const OFFLINE_TOAST = "order-alarm-offline";

/**
 * Rich order toast content rendered as a JSX node.
 * Sonner accepts any React node as the first argument.
 */
const OrderToastContent = ({ orderNumber, storeName, onView }) => (
  <>
    <style>{`
      .order-toast-wrap {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        width: 100%;
      }
      .order-toast-icon-ring {
        flex-shrink: 0;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: linear-gradient(135deg, #172B4D 0%, #2a4a8a 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(23,43,77,0.35);
        font-size: 20px;
        position: relative;
      }
      .order-toast-icon-ring::after {
        content: '';
        position: absolute;
        inset: -3px;
        border-radius: 50%;
        border: 2px solid rgba(23,43,77,0.15);
        animation: pulse-ring 2s ease-out infinite;
      }
      @keyframes pulse-ring {
        0%   { transform: scale(0.9); opacity: 1; }
        70%  { transform: scale(1.2); opacity: 0; }
        100% { transform: scale(1.2); opacity: 0; }
      }
      .order-toast-body {
        flex: 1;
        min-width: 0;
      }
      .order-toast-title {
        font-size: 13.5px;
        font-weight: 700;
        color: #0f1f38;
        margin: 0 0 2px;
        line-height: 1.3;
      }
      .order-toast-sub {
        font-size: 12px;
        color: #64748b;
        margin: 0 0 10px;
        line-height: 1.4;
      }
      .order-toast-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 11px;
        font-weight: 600;
        color: #172B4D;
        background: rgba(23,43,77,0.08);
        border: 1px solid rgba(23,43,77,0.15);
        border-radius: 20px;
        padding: 2px 8px;
        margin-bottom: 10px;
        letter-spacing: 0.02em;
      }
      .order-toast-actions {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .order-toast-btn-primary {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 6px 14px;
        border-radius: 7px;
        font-size: 12px;
        font-weight: 600;
        background: #172B4D;
        color: #fff;
        border: none;
        cursor: pointer;
        text-decoration: none;
        transition: background 0.18s ease, transform 0.12s ease;
        box-shadow: 0 2px 8px rgba(23,43,77,0.3);
        letter-spacing: 0.01em;
      }
      .order-toast-btn-primary:hover {
        background: #1e3a6e;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(23,43,77,0.4);
        color: #fff;
      }
      .order-toast-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #22c55e;
        box-shadow: 0 0 0 2px rgba(34,197,94,0.25);
        flex-shrink: 0;
      }
      .order-toast-live-label {
        font-size: 10.5px;
        color: #22c55e;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
    `}</style>

    <div className="order-toast-wrap">
      {/* Animated icon */}
      <div className="order-toast-icon-ring">🛒</div>

      {/* Body */}
      <div className="order-toast-body">
        <p className="order-toast-title">New Order Received!</p>
        <p className="order-toast-sub">A customer just placed an order {storeName ? `in ${storeName}` : "on your store"}.</p>

        {/* Order badge */}
        <span className="order-toast-badge">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <circle cx="5" cy="5" r="4" stroke="#172B4D" strokeWidth="1.5"/>
            <path d="M5 3v2.5l1.5 1" stroke="#172B4D" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
          Order #{orderNumber}
        </span>

        {/* Actions */}
        <div className="order-toast-actions">
          <button
            className="order-toast-btn-primary"
            onClick={onView}
          >
            View Order
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
              <path d="M2 5.5h7M6.5 3l3 2.5-3 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>

          {/* Live indicator */}
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span className="order-toast-dot" />
            <span className="order-toast-live-label">Live</span>
          </span>
        </div>
      </div>
    </div>
  </>
);

const OrderNotificationPoller = () => {
  const [cookies] = useCookies(["uat"]);
  const queryClient = useQueryClient();
  const router = useRouter();
  const lng = usePathname()?.split("/")[1] || "en";
  const isFetchingRef = useRef(false);
  const seenIdsRef = useRef(null);
  const failuresRef = useRef(0);
  const navRef = useRef({ router, lng });
  navRef.current = { router, lng };

  useEffect(() => {
    if (!cookies.uat) return;

    // Each open tab keeps its own list, so one muted tab can't silence the others
    seenIdsRef.current = loadSeenOrderIds();
    failuresRef.current = 0;

    // Request browser notification permission if not already decided
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(err => console.error("Error requesting notification permission:", err));
    }

    const openOrder = (orderNumber) => {
      const { router, lng } = navRef.current;
      router.push(`/${lng}/order/details/${orderNumber}`);
    };

    const goToLogin = () => {
      // With an old token still in the cookie, the login page sends you back to the dashboard
      Cookies.remove("uat");
      navRef.current.router.push(`/${navRef.current.lng}/auth/login`);
    };

    // The alarm must never be off without staff knowing
    const showAlarmOff = (response) => {
      const loggedOut = response?.response?.status === 401;
      failuresRef.current += 1;
      // A single failed check is normal; warn after about 30 seconds
      if (!loggedOut && failuresRef.current < 6) return;
      toast.error(loggedOut ? "You're logged out, so the order alarm is off." : "Can't check for new orders. The order alarm is off.", {
        id: OFFLINE_TOAST,
        duration: Infinity,
        description: loggedOut ? "Log in again to turn it back on." : "Check the internet connection. It turns back on by itself.",
        action: loggedOut
          ? { label: "Log in", onClick: goToLogin }
          : undefined,
      });
    };

    // Browsers block sound until the page has been clicked once after loading
    const checkSound = () => {
      if (isAudioReady()) {
        toast.dismiss(LOCKED_TOAST);
        return;
      }
      toast.warning("Order alarm sound is off", {
        id: LOCKED_TOAST,
        duration: Infinity,
        description: "Click anywhere on this page to turn it on.",
        action: { label: "Turn on", onClick: () => unlockAudioContext() },
      });
    };

    const alertOrder = (order) => {
      const orderNumber = order.order_number || order.id;
      const toastId = `order-${orderNumber}`;

      // Standard browser desktop notification
      if ("Notification" in window && Notification.permission === "granted") {
        try {
          const notification = new Notification("New Order Received!", {
            body: `Order #${orderNumber} has been placed.`,
            icon: "/assets/images/logo/logo.png",
          });
          notification.onclick = () => {
            window.focus();
            openOrder(orderNumber);
          };
        } catch (e) {
          console.error("Failed to create browser notification:", e);
        }
      }

      // Sonner rich toast
      toast(
        <OrderToastContent
          orderNumber={orderNumber}
          storeName={STORE_NAMES[order.store_id]}
          onView={() => {
            toast.dismiss(toastId);
            openOrder(orderNumber);
          }}
        />,
        {
          id: toastId,
          duration: 10000,
          position: "top-right",
          unstyled: false,
          style: {
            padding: "14px 16px",
            borderRadius: "14px",
            border: "1px solid rgba(23,43,77,0.15)",
            background: "#fff",
            boxShadow: "0 8px 30px rgba(23,43,77,0.12), 0 2px 8px rgba(0,0,0,0.06)",
            minWidth: "320px",
            maxWidth: "360px",
          },
        }
      );
    };

    const checkForNewOrders = async () => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      try {
        const response = await request({
          url: OrderAPI,
          method: "get",
          // Without a timeout one hung request would stop the alarm for good
          timeout: 15000,
          params: {
            paginate: 30, // enough to include orders that were paid late
            page: 1,
            sort: "desc",
            field: "created_at",
            store_id: null, // null = don't add the switched store: ring for every store
            _t: Date.now(), // Prevent browser/proxy 304 or disk cache
          },
          headers: {
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
            Expires: "0",
            "X-Store-Id": false, // false = leave the header out, see store_id above
          },
        });

        const responseData = response?.data;
        let orders = null;
        if (Array.isArray(responseData)) {
          orders = responseData;
        } else if (Array.isArray(responseData?.data)) {
          orders = responseData.data;
        } else if (Array.isArray(responseData?.data?.data)) {
          orders = responseData.data.data;
        }

        // request() returns errors instead of throwing them
        if (!orders) {
          showAlarmOff(response);
          return;
        }
        failuresRef.current = 0;
        toast.dismiss(OFFLINE_TOAST);
        checkSound();

        const firstRun = seenIdsRef.current === null;
        const { fresh, seenIds } = pickNewOrders(seenIdsRef.current, orders);
        seenIdsRef.current = seenIds;
        if (firstRun) saveSeenOrderIds(seenIds);
        if (fresh.length === 0) return;
        saveSeenOrderIds(seenIds);

        // 1. One siren, then a notification for every new order
        playNotificationSound();
        fresh.slice(-5).forEach(alertOrder);

        // 2. Invalidate React Query caches so all open views (Order table, Notifications, Badges) update automatically without refresh
        try {
          queryClient.invalidateQueries([OrderAPI]);
          queryClient.invalidateQueries([NotificationsAPI]);
          queryClient.invalidateQueries(["NotificationsAPI"]);
          queryClient.invalidateQueries([BadgeApi]);
        } catch (qErr) {
          console.warn("Could not invalidate queries:", qErr);
        }

        // 3. Dispatch window custom event for page-level reactivity
        window.dispatchEvent(new CustomEvent("new-order-received", { detail: fresh[fresh.length - 1] }));
      } catch (err) {
        console.error("Error checking for new orders:", err);
      } finally {
        isFetchingRef.current = false;
      }
    };

    // Run immediately on mount/auth change
    checkForNewOrders();

    // Poll every 5 seconds
    const interval = setInterval(checkForNewOrders, 5000);

    // Browsers slow timers in background tabs, so check at once when it's opened again
    const onVisible = () => {
      if (document.visibilityState === "visible") checkForNewOrders();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      toast.dismiss(LOCKED_TOAST);
      toast.dismiss(OFFLINE_TOAST);
    };
  }, [cookies.uat, queryClient]);

  return null;
};

export default OrderNotificationPoller;
