import SellerOrderDetails from "@/seller-components/Orders/SellerOrderDetails";

export const metadata = {
    title: "Order details · Quick for Business",
};

export default async function Page({ params }) {
    const { orderid } = await params;
    return <SellerOrderDetails orderId={decodeURIComponent(orderid)} />;
}
