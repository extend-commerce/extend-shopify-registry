import {
  type PriceListCustomer,
  type PriceListDetail,
} from "@/registry/extend-shopify/blocks/detail-page/price-list-detail";

const CUSTOMER_NAMES = [
  "Amelia Stone",
  "Noah Ward",
  "Priya Raman",
  "Lucas Meyer",
  "Sofia Alvarez",
  "Daniel Okafor",
  "Hannah Lindqvist",
  "Mateo Rossi",
  "Chloe Bennett",
  "Ibrahim Haddad",
  "Grace Nguyen",
  "Oliver Schmidt",
  "Maya Patel",
  "Ethan Brooks",
  "Zoe Fischer",
  "Leo Tanaka",
  "Isla Murray",
  "Omar Farouk",
  "Ruby Chen",
  "Felix Novak",
  "Nora Jensen",
  "Henry Walsh",
  "Aisha Khan",
  "Jack Moreau",
];

const WORST_CASE_CUSTOMER_COUNT = 1000;
const LONG_NAME =
  "International distributor contract pricing for enterprise accounts with annual volume commitments and regional exceptions";
const LONG_CUSTOMER_NAME = "Alexandria Montgomery-Featherstonehaugh the Third of Northern Territories Trading";

function emailFor(name: string): string {
  return `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`;
}

function makeCustomers(): PriceListCustomer[] {
  return CUSTOMER_NAMES.map((name, index) => ({ id: `customer-${index + 1}`, name, email: emailFor(name) }));
}

function makeWorstCaseCustomers(): PriceListCustomer[] {
  const manyCustomers = Array.from({ length: WORST_CASE_CUSTOMER_COUNT - 2 }, (_, index) => ({
    id: `customer-${index + 1}`,
    name: `Customer ${index + 1}`,
    email: index % 3 === 0 ? null : `customer${index + 1}@example.com`,
  }));
  return [
    { id: "customer-long", name: LONG_CUSTOMER_NAME, email: `${LONG_CUSTOMER_NAME.toLowerCase().replace(/\W+/g, ".")}@example.com` },
    ...manyCustomers,
    { id: "customer-last", name: "Z", email: null },
  ];
}

const STANDARD_WHOLESALE: PriceListDetail = {
  id: "price-list-1",
  status: "active",
  updatedAt: "2026-12-08",
  notes: "Popular with distributors who reorder every month",
  fields: {
    name: "Standard wholesale",
    description: "Default prices for approved wholesale buyers",
    currency: "USD",
    percentOff: "15",
    minimumOrder: "250.00",
    isCompareAtPriceHidden: false,
  },
  customers: makeCustomers(),
};

const NO_CUSTOMERS: PriceListDetail = {
  ...STANDARD_WHOLESALE,
  id: "price-list-2",
  status: "draft",
  notes: "",
  fields: { ...STANDARD_WHOLESALE.fields, name: "New customer trial", description: "", minimumOrder: "" },
  customers: [],
};

const WORST_CASE: PriceListDetail = {
  id: "price-list-3",
  status: "scheduled",
  updatedAt: null,
  notes: "",
  fields: {
    name: LONG_NAME,
    description: "",
    currency: "EUR",
    percentOff: "100",
    minimumOrder: "",
    isCompareAtPriceHidden: true,
  },
  customers: makeWorstCaseCustomers(),
};

export type DetailPageScene = {
  priceList: PriceListDetail | null;
  isLoading: boolean;
  /** The preview makes every save fail, so the save error state can be seen. */
  shouldSaveFail: boolean;
};

export function getDetailPageScene(state: string): DetailPageScene {
  if (state === "loading") return { priceList: null, isLoading: true, shouldSaveFail: false };
  if (state === "load-error") return { priceList: null, isLoading: false, shouldSaveFail: false };
  if (state === "no-customers") return { priceList: NO_CUSTOMERS, isLoading: false, shouldSaveFail: false };
  if (state === "save-error") return { priceList: STANDARD_WHOLESALE, isLoading: false, shouldSaveFail: true };
  if (state === "worst-case") return { priceList: WORST_CASE, isLoading: false, shouldSaveFail: false };
  return { priceList: STANDARD_WHOLESALE, isLoading: false, shouldSaveFail: false };
}

export function makeNewCustomer(customerCount: number): PriceListCustomer {
  const number = customerCount + 1;
  return { id: `new-customer-${number}`, name: `New customer ${number}`, email: `new.customer.${number}@example.com` };
}
