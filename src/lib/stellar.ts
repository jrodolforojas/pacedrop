export const TESTNET_USDC = {
  code: "USDC",
  issuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
} as const;

export const shortAddress = (address: string) =>
  `${address.slice(0, 6)}…${address.slice(-6)}`;
