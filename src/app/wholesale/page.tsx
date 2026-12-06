import type { Metadata } from "next";
import WholesaleShop from "./wholesale-shop";
import "./wholesale.css";

export const metadata: Metadata = {
  title: "Wholesale Ceylon Tea | Yakkalamulla Tea Factory",
  description:
    "Browse Ceylon tea products, build an inquiry cart, and export your request as a PDF.",
};

export default function WholesalePage() {
  return <WholesaleShop />;
}
