import type { Metadata } from "next";
import WholesaleShop from "./wholesale-shop";
import "./wholesale.css";

export const metadata: Metadata = {
  title: "Wholesale Ceylon Tea | Yakkalamulla Tea Factory",
  description:
    "Browse Ceylon tea products, submit wholesale inquiries, and track payment and delivery status from your account.",
};

export default function WholesalePage() {
  return <WholesaleShop />;
}
