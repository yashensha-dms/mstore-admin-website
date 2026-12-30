"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Cookies from "js-cookie";
import { useParams, usePathname, useRouter } from "next/navigation";
import { SELLER_COOKIE } from "@/Utils/AxiosUtils/apiV2";
import useSellerMe from "@/Components/V2/useSellerMe";

// Seller portal: sellers sign in with their own login (not the admin login)
// and manage only their store. Lives at /admin/<lng>/seller-portal.
export default function SellerPortalLayout({ children }) {
  const { lng } = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname?.includes("/seller-portal/login");
  const [hasToken, setHasToken] = useState(null);

  useEffect(() => {
    const t = !!Cookies.get(SELLER_COOKIE);
    setHasToken(t);
    if (!t && !isLogin) router.replace(`/${lng}/seller-portal/login`);
  }, [isLogin, lng, router]);

  const me = useSellerMe({ enabled: !!hasToken && !isLogin });

  if (isLogin) return <div className="seller-portal">{children}</div>;
  if (!hasToken) return null;

  const isOwner = me.data?.user?.role === "owner";
  const nav = [
    { href: `/${lng}/seller-portal`, label: "Overview" },
    { href: `/${lng}/seller-portal/store`, label: "Store profile" },
    { href: `/${lng}/seller-portal/deals`, label: "Group deals" },
    { href: `/${lng}/seller-portal/products`, label: "Products" },
    ...(isOwner ? [{ href: `/${lng}/seller-portal/staff`, label: "Staff" }] : []),
    { href: `/${lng}/seller-portal/password`, label: "Password" },
  ];

  const signOut = () => {
    Cookies.remove(SELLER_COOKIE);
    router.replace(`/${lng}/seller-portal/login`);
  };

  return (
    <div className="seller-portal" style={{ minHeight: "100vh", background: "#f4f6fb" }}>
      <header style={{ background: "#0B2253", color: "#fff" }}>
        <div className="container-xl d-flex flex-wrap align-items-center justify-content-between gap-2 py-3">
          <div>
            <div style={{ fontSize: 13, opacity: 0.75 }}>Labm seller portal</div>
            <div className="fw-bold" style={{ fontSize: 18 }}>
              {me.data?.seller?.name || "…"}
            </div>
          </div>
          <div className="d-flex align-items-center gap-3">
            <span style={{ fontSize: 14, opacity: 0.85 }}>
              {me.data?.user?.name}
              {me.data?.user?.role ? ` (${me.data.user.role})` : ""}
            </span>
            <button type="button" className="btn btn-sm btn-outline-light" onClick={signOut}>
              Sign out
            </button>
          </div>
        </div>
        <nav className="container-xl d-flex gap-1 overflow-auto" aria-label="Seller portal">
          {nav.map((n) => {
            const active = n.href.endsWith("/seller-portal") ? pathname?.endsWith("/seller-portal") : pathname?.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className="px-3 py-2 text-nowrap"
                style={{
                  color: "#fff",
                  opacity: active ? 1 : 0.75,
                  borderBottom: `3px solid ${active ? "#00AEEF" : "transparent"}`,
                  fontWeight: active ? 600 : 500,
                  textDecoration: "none",
                }}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="container-xl py-4">{children}</main>
    </div>
  );
}
