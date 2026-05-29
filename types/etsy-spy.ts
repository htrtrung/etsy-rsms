export interface EtsySpyShop {
  id: number;
  shop_name: string;
  shop_url: string;
  notes?: string | null;
  owner_user_id: number | null;
  owner_username: string;
  owner_deleted?: boolean;
  created_at: string;
  updated_at?: string | null;
}

export interface EtsySpyShopCreate {
  shop_url: string;
  shop_name?: string;
  notes?: string;
}
