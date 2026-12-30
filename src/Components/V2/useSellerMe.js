"use client";
import { useQuery } from "@tanstack/react-query";
import { sellerApi } from "@/Utils/AxiosUtils/apiV2";

// The signed-in seller portal user and their store (shared cache with the layout)
export default function useSellerMe({ enabled = true } = {}) {
  return useQuery({
    enabled,
    queryKey: ["seller-me"],
    queryFn: async () => (await sellerApi.get("seller/me")).data.data,
    staleTime: 60_000,
  });
}
