"use client";

import { CavosProvider } from "@cavos/kit/react";
import { TrustlessWorkConfig, development } from "@trustless-work/escrow";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <CavosProvider
      config={{
        appId: process.env.NEXT_PUBLIC_CAVOS_APP_ID,
        chains: ["stellar"],
        network: "testnet",
        appSalt: process.env.NEXT_PUBLIC_CAVOS_APP_SALT ?? "pacedrop",
        socialRecovery: true,
        deviceApproval: "enclave",
      }}
    >
      <TrustlessWorkConfig
        baseURL={development}
        apiKey={process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY ?? ""}
      >
        {children}
      </TrustlessWorkConfig>
    </CavosProvider>
  );
}
