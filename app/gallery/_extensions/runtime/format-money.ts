export function formatMoney(money: { amount: number; currencyCode: string }): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: money.currencyCode }).format(money.amount);
}
