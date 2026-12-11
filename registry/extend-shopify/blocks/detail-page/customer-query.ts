import { type PriceListCustomer } from "./price-list-detail";

export const PAGE_SIZE = 10;

export function filterCustomers(customers: PriceListCustomer[], search: string): PriceListCustomer[] {
  const term = search.trim().toLowerCase();
  if (term === "") return customers;
  return customers.filter((customer) => `${customer.name} ${customer.email ?? ""}`.toLowerCase().includes(term));
}

export function getPageCount(rowCount: number): number {
  return Math.max(1, Math.ceil(rowCount / PAGE_SIZE));
}

/** Keeps the page inside the rows that exist, so removing the last row of a page does not leave an empty page. */
export function clampPage(page: number, rowCount: number): number {
  return Math.min(Math.max(1, page), getPageCount(rowCount));
}

export function getPageRows(customers: PriceListCustomer[], page: number): PriceListCustomer[] {
  const start = (clampPage(page, customers.length) - 1) * PAGE_SIZE;
  return customers.slice(start, start + PAGE_SIZE);
}
