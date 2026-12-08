const PROTOCOL_FEE_RATE = 0.003;
const STELLAR_DECIMALS = 1e7;

export const formatMoney = (amount: number | string) =>
  `$${Number(amount).toFixed(2)}`;

export const retainedFor = (prize: number) =>
  Math.ceil((prize / (1 - PROTOCOL_FEE_RATE)) * STELLAR_DECIMALS) /
  STELLAR_DECIMALS;
