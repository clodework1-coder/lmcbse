import {
  getActiveProductsServer,
  getPublicCheckoutConfig,
} from "@/lib/store-data";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, checkoutConfig] = await Promise.all([
    getActiveProductsServer(),
    getPublicCheckoutConfig(),
  ]);
  return (
    <StorefrontClient
      products={products}
      paymentsEnabled={checkoutConfig.livePaymentsEnabled}
    />
  );
}
