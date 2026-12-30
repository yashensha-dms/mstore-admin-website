"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Table } from "reactstrap";
import { sellerApi, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { Empty, ErrorBox, Loading, Pager, V2Card } from "@/Components/V2/V2UI";
import { ProductRow, useProductsByIds } from "@/Components/V2/ProductTools";

const SellerProducts = () => {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["seller-products", page],
    keepPreviousData: true,
    queryFn: async () => (await sellerApi.get("seller/products", { params: { page, per_page: 25 } })).data,
  });
  const ids = data?.data?.product_ids || [];
  const products = useProductsByIds(ids, { useAdminClient: false });

  return (
    <V2Card title="Products" subtitle="Products listed under your store in the Labm app. To add or change a product, contact the Labm team.">
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <ErrorBox message={v2Message(error)} onRetry={refetch} />
      ) : !ids.length ? (
        <Empty title="No products yet">The Labm team will list your products for you.</Empty>
      ) : products.isLoading ? (
        <Loading label="Loading product details…" />
      ) : (
        <>
          <div className="table-responsive">
            <Table className="align-middle mb-0">
              <tbody>
                {(products.data || ids.map((id) => ({ id, name: `Product #${id}` }))).map((p) => (
                  <ProductRow key={p.id} p={p} />
                ))}
              </tbody>
            </Table>
          </div>
          <Pager meta={data.meta} onPage={setPage} />
        </>
      )}
    </V2Card>
  );
};

export default SellerProducts;
