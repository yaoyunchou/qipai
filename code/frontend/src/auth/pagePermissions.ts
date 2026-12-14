export const PagePerm = {
  FloorOpen: "floor.open",
  FloorClose: "floor.close",
  OrderAdjustPrice: "order.adjust_price",
  OrderReset: "order.reset",
} as const;

export type PagePermCode = (typeof PagePerm)[keyof typeof PagePerm];

const ROLE_PERMS: Record<string, readonly PagePermCode[]> = {
  CASHIER: [PagePerm.FloorOpen, PagePerm.FloorClose],
  MANAGER: [PagePerm.FloorOpen, PagePerm.FloorClose],
  ADMIN: [PagePerm.FloorOpen, PagePerm.FloorClose, PagePerm.OrderAdjustPrice, PagePerm.OrderReset],
  SHAREHOLDER: [],
  COMPANION: [],
};

export function can(role: string | undefined, code: PagePermCode) {
  if (!role) return false;
  return (ROLE_PERMS[role] ?? []).includes(code);
}
