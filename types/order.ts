export interface EtsyOrderItem {
  id: number;
  order_number: string;
  product_name?: string;
  shop?: string;
  personalize?: string | null;
  quantity?: string;
  price?: string;
  item_img?: string | null;
  type_size?: string;
  color?: string;
  product_type?: string | null;
  personalized_item?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface EtsyOrder {
  order_number: string;
  shop_name?: string | null;
  tracking_number?: string | null;
  carrier?: string | null;
  shipped_at?: string | null;
  tracking_status?: string | null;
  status: "processing" | "shipping" | "done" | "refund" | string;
  customer_address?: string | null;
  discount_code?: string | null;
  ship_by_date?: string | null;
  item_total?: string | null;
  discount?: string | null;
  subtotal?: string | null;
  shipping_cost?: string | null;
  sales_tax?: string | null;
  order_total?: string | null;
  order_time?: string | null;
  text_html?: string | null;
  raw_html?: string | null;
  created_at?: string;
  updated_at?: string;
  items: EtsyOrderItem[];
}

export interface EtsyOrderListResponse {
  data: EtsyOrder[];
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export interface EtsyOrderUpdate {
  tracking_number?: string | null;
  carrier?: string | null;
  shipped_at?: string | null;
  tracking_status?: string | null;
  order_status?: "processing" | "shipping" | "done" | "refund" | string;
}
