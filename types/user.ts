export type UserRole = "SUPER_ADMIN" | "ADMIN" | "STAFF";

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  assigned_shops?: string[];
}

export interface UserListResponse {
  items: User[];
  total: number;
  page: number;
  page_size: number;
}

export interface UserCreate {
  username: string;
  email: string;
  password: string;
  role?: UserRole;
  is_active?: boolean;
  assigned_shop_ids?: number[];
}

export interface UserUpdate {
  username?: string;
  email?: string;
  password?: string;
  role?: UserRole;
  is_active?: boolean;
   assigned_shop_ids?: number[];
}

export const ROLE_OPTIONS = [
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "ADMIN", label: "Admin" },
  { value: "STAFF", label: "Staff" },
] as const;

export interface ShopSummary {
  id: number;
  name: string;
  assigned_staff: string[];
  mailbox_role?: string | null;
  shop_type?: "seller" | "builder" | "mixed" | "unknown" | string | null;
  shop_type_label?: string | null;
}

export function formatShopDisplayName(shop: Pick<ShopSummary, "name" | "shop_type" | "shop_type_label">): string {
  const normalizedType = (shop.shop_type || "").toString().trim().toLowerCase();

  if (normalizedType === "seller") {
    return `[SHOP BAN] ${shop.name}`;
  }

  if (normalizedType === "builder") {
    return `[SHOP NUOI] ${shop.name}`;
  }

  if (normalizedType === "mixed") {
    return `[HON HOP] ${shop.name}`;
  }

  if (shop.shop_type_label) {
    return `[${shop.shop_type_label.toUpperCase()}] ${shop.name}`;
  }

  return shop.name;
}

export interface ShopAssignment {
  id: number;
  user_id: number;
  username: string;
  shop_id: number;
  shop_name: string;
  assigned_at: string;
  unassigned_at: string | null;
}
