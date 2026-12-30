"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Col, Row } from "reactstrap";
import { sellerApi, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ErrorBox, Loading, StatusBadge, V2Card, money } from "@/Components/V2/V2UI";

const Overview = () => {
  const { lng } = useParams();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["seller-store"],
    queryFn: async () => (await sellerApi.get("seller/store")).data.data,
  });

  if (isLoading) return <Loading />;
  if (isError) return <ErrorBox message={v2Message(error)} onRetry={refetch} />;

  const missing = [
    !data.description && "a short description",
    !data.logo_url && "a logo",
    !data.delivery_eta && "your delivery time",
    !data.return_policy && "your return policy",
  ].filter(Boolean);

  const stats = [
    { label: "Status", value: <StatusBadge value={data.status} /> },
    { label: "Products", value: data.product_count },
    { label: "Delivery charge", value: money(data.delivery_charge) },
    { label: "Verified", value: data.is_verified ? "Yes" : "Not yet" },
  ];

  return (
    <>
      {missing.length > 0 && (
        <div className="alert alert-info d-flex flex-wrap align-items-center justify-content-between gap-2">
          <span>Your store page is missing {missing.join(", ")}. Shoppers trust stores with a complete page.</span>
          <Link href={`/${lng}/seller-portal/store`} className="btn btn-sm btn-primary">
            Complete profile
          </Link>
        </div>
      )}
      <Row className="g-3 mb-3">
        {stats.map((s) => (
          <Col key={s.label} xs="6" lg="3">
            <div className="bg-white rounded-3 border p-3 h-100">
              <div className="text-muted" style={{ fontSize: 13 }}>{s.label}</div>
              <div className="fw-bold mt-1" style={{ fontSize: 22 }}>{s.value}</div>
            </div>
          </Col>
        ))}
      </Row>
      <V2Card title="What you can do here">
        <ul className="mb-0">
          <li>Keep your store profile, delivery charge and return policy up to date. The app shows them on your page and your deals.</li>
          <li>See the products Labm has listed for your store.</li>
          <li>Create group deals for your products. Labm reviews them before they go live.</li>
          <li>Orders from your group deals will appear here soon.</li>
        </ul>
      </V2Card>
    </>
  );
};

export default Overview;
