"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Pencil, Package, Database, Truck, FileSpreadsheet } from "lucide-react";
import { etsyOrdersApi, shopsApi } from "@/lib/api";
import { formatDate, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddTrackingDialog } from "@/components/orders/AddTrackingDialog";
import { OrderEditDialog } from "@/components/orders/OrderEditDialog";
import { useToast } from "@/hooks/use-toast";
import type { EtsyOrder, EtsyOrderUpdate } from "@/types";
import type { ShopSummary } from "@/types/user";

const PAGE_SIZE_OPTIONS = [10, 15, 25, 50, 100, 200] as const;
const ORDERS_CACHE_KEY = "etsy_orders_cache_v4";
const DATE_FILTER_MODES = ["single", "range"] as const;

type OrdersCacheEntry = {
  timestamp: number;
  total: number;
  orders: EtsyOrder[];
};

type OrdersCacheMap = Record<string, OrdersCacheEntry>;
type DateFilterMode = (typeof DATE_FILTER_MODES)[number];

export default function OrdersPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<EtsyOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZE_OPTIONS)[number]>(10);
  const [shopOptions, setShopOptions] = useState<ShopSummary[]>([]);
  const [draftShopFilter, setDraftShopFilter] = useState("");
  const [draftSearchFilter, setDraftSearchFilter] = useState("");
  const [draftDateFilterMode, setDraftDateFilterMode] = useState<DateFilterMode>("single");
  const [draftSingleDate, setDraftSingleDate] = useState("");
  const [draftDateFrom, setDraftDateFrom] = useState("");
  const [draftDateTo, setDraftDateTo] = useState("");
  const [appliedShopFilter, setAppliedShopFilter] = useState("");
  const [appliedSearchFilter, setAppliedSearchFilter] = useState("");
  const [appliedDateFrom, setAppliedDateFrom] = useState("");
  const [appliedDateTo, setAppliedDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [trackingDialogOpen, setTrackingDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<EtsyOrder | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selectedOrderNumbers, setSelectedOrderNumbers] = useState<string[]>([]);

  const selectedShopOption = shopOptions.find((shop) => shop.name === draftShopFilter);

  const renderShopTypeBadge = (shop: ShopSummary) => {
    const normalizedType = (shop.shop_type || "").toString().trim().toLowerCase();

    if (normalizedType === "builder") {
      return (
        <span className="inline-flex shrink-0 rounded-full border border-emerald-700 bg-emerald-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
          Nuoi
        </span>
      );
    }

    if (normalizedType === "seller") {
      return (
        <span className="inline-flex shrink-0 rounded-full border border-sky-700 bg-sky-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
          Ban
        </span>
      );
    }

    if (normalizedType === "mixed") {
      return (
        <span className="inline-flex shrink-0 rounded-full border border-amber-500 bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-950">
          Mix
        </span>
      );
    }

    return (
      <span className="inline-flex shrink-0 rounded-full border border-slate-500 bg-slate-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
        Shop
      </span>
    );
  };

  const getErrorMessage = (error: any, fallback: string) => {
    const detail = error?.response?.data?.detail;
    if (Array.isArray(detail)) {
      return detail
        .map((d: any) => {
          if (typeof d === "string") return d;
          if (d && typeof d === "object") return d.msg || JSON.stringify(d);
          return String(d);
        })
        .join("; ");
    }
    if (typeof detail === "string") return detail;
    if (detail && typeof detail === "object") {
      return (detail as any).msg || JSON.stringify(detail);
    }
    return fallback;
  };

  const getCacheId = () =>
    `page:${page}:size:${pageSize}:shop:${appliedShopFilter || "all"}:search:${appliedSearchFilter || "none"}:from:${appliedDateFrom || "none"}:to:${appliedDateTo || "none"}`;

  const readCacheMap = (): OrdersCacheMap => {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem(ORDERS_CACHE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as OrdersCacheMap;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  };

  const writeCacheEntry = (entry: OrdersCacheEntry) => {
    if (typeof window === "undefined") return;
    const cacheMap = readCacheMap();
    cacheMap[getCacheId()] = entry;
    localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(cacheMap));
  };

  const readCacheEntry = (): OrdersCacheEntry | null => {
    const cacheMap = readCacheMap();
    return cacheMap[getCacheId()] || null;
  };

  const normalizeOrdersResponse = (response: any): OrdersCacheEntry => {
    if (Array.isArray(response?.data) && response?.pagination) {
      return {
        timestamp: Date.now(),
        total: response.pagination.total_items || 0,
        orders: response.data,
      };
    }

    if (Array.isArray(response?.orders)) {
      return {
        timestamp: Date.now(),
        total: response.total || 0,
        orders: response.orders,
      };
    }

    throw new Error("Unexpected orders response shape");
  };

  const fetchOrders = async (options?: { background?: boolean }) => {
    if (!options?.background) {
      setLoading(true);
    }
    try {
      const response = await etsyOrdersApi.list({
        page,
        page_size: pageSize,
        shop_name: appliedShopFilter || undefined,
        search: appliedSearchFilter || undefined,
        date_from: appliedDateFrom || undefined,
        date_to: appliedDateTo || undefined,
      });
      const normalized = normalizeOrdersResponse(response);

      setOrders(normalized.orders);
      setTotal(normalized.total);
      writeCacheEntry(normalized);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: getErrorMessage(error, "Failed to fetch orders"),
      });
    } finally {
      if (!options?.background) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const loadShopOptions = async () => {
      try {
        const response = await shopsApi.overview();
        setShopOptions(Array.isArray(response) ? response : []);
      } catch (error) {
        console.error("Failed to fetch shop options:", error);
      }
    };

    void loadShopOptions();
  }, []);

  useEffect(() => {
    const cached = readCacheEntry();
    if (cached) {
      setOrders(cached.orders || []);
      setTotal(cached.total || 0);
      setLoading(false);
      void fetchOrders({ background: true });
      return;
    }

    void fetchOrders();
  }, [page, pageSize, appliedShopFilter, appliedSearchFilter, appliedDateFrom, appliedDateTo]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await etsyOrdersApi.sync(100);
      const res = await etsyOrdersApi.resyncMissingProductTitle(500);
      await fetchOrders();
      toast({
        title: "Success",
        description: getErrorMessage(
          { response: { data: { detail: res?.message } } },
          "Sync completed and latest orders were loaded."
        ),
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Sync Failed",
        description: getErrorMessage(error, "Failed to sync orders"),
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleRefreshFromServer = async () => {
    await fetchOrders();
    toast({
      title: "Refreshed",
      description: "Loaded latest orders from backend.",
    });
  };

  const handlePageSizeChange = (value: string) => {
    const nextPageSize = Number(value) as (typeof PAGE_SIZE_OPTIONS)[number];
    if (!PAGE_SIZE_OPTIONS.includes(nextPageSize)) {
      return;
    }

    setPage(1);
    setPageSize(nextPageSize);
  };

  const handleShopFilterChange = (value: string) => {
    setDraftShopFilter(value === "__all__" ? "" : value);
  };

  const handleDateFilterModeChange = (value: string) => {
    const nextMode = value as DateFilterMode;
    if (!DATE_FILTER_MODES.includes(nextMode)) {
      return;
    }
    setDraftDateFilterMode(nextMode);
  };

  const handleApplyFilters = () => {
    let nextDateFrom = "";
    let nextDateTo = "";

    if (draftDateFilterMode === "single") {
      nextDateFrom = draftSingleDate;
      nextDateTo = draftSingleDate;
    } else {
      nextDateFrom = draftDateFrom;
      nextDateTo = draftDateTo;
    }

    setPage(1);
    setAppliedShopFilter(draftShopFilter);
    setAppliedSearchFilter(draftSearchFilter.trim());
    setAppliedDateFrom(nextDateFrom);
    setAppliedDateTo(nextDateTo);
  };

  const handleClearFilters = () => {
    setPage(1);
    setDraftShopFilter("");
    setDraftSearchFilter("");
    setDraftDateFilterMode("single");
    setDraftSingleDate("");
    setDraftDateFrom("");
    setDraftDateTo("");
    setAppliedShopFilter("");
    setAppliedSearchFilter("");
    setAppliedDateFrom("");
    setAppliedDateTo("");
  };

  const rows = useMemo(() => orders, [orders]);

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const blob =
        selectedOrderNumbers.length > 0
          ? await etsyOrdersApi.exportSelectedExcel({
              order_numbers: selectedOrderNumbers,
            })
          : await etsyOrdersApi.exportExcel({
              shop_name: appliedShopFilter || undefined,
              search: appliedSearchFilter || undefined,
              date_from: appliedDateFrom || undefined,
              date_to: appliedDateTo || undefined,
            });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `etsy-orders-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast({
        title: "Success",
        description:
          selectedOrderNumbers.length > 0
            ? `Exported ${selectedOrderNumbers.length} selected orders to Excel.`
            : "Exported orders to Excel.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Export Failed",
        description: getErrorMessage(error, "Failed to export orders"),
      });
    } finally {
      setExporting(false);
    }
  };

  const toggleOrderSelection = (orderNumber: string, checked: boolean) => {
    setSelectedOrderNumbers((current) => {
      if (checked) {
        return current.includes(orderNumber) ? current : [...current, orderNumber];
      }
      return current.filter((value) => value !== orderNumber);
    });
  };

  const visibleOrderNumbers = useMemo(() => rows.map((order) => order.order_number), [rows]);
  const allVisibleOrdersSelected =
    visibleOrderNumbers.length > 0 &&
    visibleOrderNumbers.every((orderNumber) => selectedOrderNumbers.includes(orderNumber));

  const handleEdit = (order: EtsyOrder) => {
    setEditingOrder(order);
    setEditDialogOpen(true);
  };

  const handleAddTracking = (order: EtsyOrder) => {
    setEditingOrder(order);
    setTrackingDialogOpen(true);
  };

  const handleSave = async (data: EtsyOrderUpdate) => {
    if (!editingOrder) return;
    setSaving(true);
    try {
      await etsyOrdersApi.update(editingOrder.order_number, data);
      toast({
        title: "Success",
        description: "Order updated successfully",
      });
      setEditDialogOpen(false);
      await fetchOrders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: getErrorMessage(error, "Failed to update order"),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTracking = async (data: EtsyOrderUpdate) => {
    if (!editingOrder) return;
    setSaving(true);
    try {
      await etsyOrdersApi.update(editingOrder.order_number, data);
      toast({
        title: "Success",
        description: "Tracking updated successfully",
      });
      setTrackingDialogOpen(false);
      await fetchOrders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: getErrorMessage(error, "Failed to update tracking"),
      });
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const statusBadge = (status: string) => {
    if (status === "refund") return <Badge className="bg-red-100 text-red-800">Refund</Badge>;
    if (status === "done") return <Badge className="bg-blue-100 text-blue-800">Done</Badge>;
    if (status === "shipping") return <Badge className="bg-green-100 text-green-800">Shipping</Badge>;
    return <Badge className="bg-yellow-100 text-yellow-800">Processing</Badge>;
  };

  const trackingBadge = (order: EtsyOrder) => {
    const trackingNumber = (order.tracking_number || "").trim();
    const trackingStatus = (order.tracking_status || "").trim();

    if (trackingNumber) {
      return <Badge className="bg-green-100 text-green-800">{trackingNumber}</Badge>;
    }

    if (trackingStatus) {
      return <Badge className="bg-blue-100 text-blue-800">{trackingStatus}</Badge>;
    }

    return <Badge className="bg-slate-100 text-slate-700">-</Badge>;
  };

  const formatAddress = (address?: string | null) => {
    if (!address) return ["-"];
    return address
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  };

  const parseMoney = (value?: string | null) => {
    if (!value) return 0;
    const parsed = parseFloat(value.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const formatOrderTime = (order: EtsyOrder) => {
    if (order.order_time) {
      const normalized = order.order_time.trim();
      const [datePart, timePart] = normalized.split(" ");
      return {
        primary: datePart || normalized,
        secondary: timePart || "",
      };
    }

    return {
      primary: formatDate(order.created_at),
      secondary: "",
    };
  };

  const buildOrderNoteLines = (order: EtsyOrder) => {
    const firstItem = order.items?.[0];
    return firstItem?.personalize ? [`Personalization: ${firstItem.personalize}`] : [];
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Order Management</h1>
          <p className="mt-1 text-sm text-muted-foreground">Synced from backend Etsy orders.</p>
          {selectedOrderNumbers.length > 0 && (
            <p className="mt-1 text-sm text-foreground">
              Selected for export: {selectedOrderNumbers.length} orders
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleExportExcel} disabled={exporting}>
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            {exporting
              ? "Exporting..."
              : selectedOrderNumbers.length > 0
                ? `Export Selected (${selectedOrderNumbers.length})`
                : "Export Excel"}
          </Button>
          {selectedOrderNumbers.length > 0 && (
            <Button variant="outline" onClick={() => setSelectedOrderNumbers([])} disabled={exporting}>
              Clear Selection
            </Button>
          )}
          <Button variant="outline" onClick={handleRefreshFromServer}>
            <Database className="mr-2 h-4 w-4" />
            Refresh from Server
          </Button>
          <Button onClick={handleSync} disabled={syncing}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {syncing ? "Syncing..." : "Sync Orders"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(0,220px)_minmax(0,220px)_minmax(0,180px)_minmax(0,180px)_minmax(0,180px)_auto_auto]">
        <Select value={draftShopFilter || "__all__"} onValueChange={handleShopFilterChange}>
          <SelectTrigger className="justify-start gap-2 [&>span]:flex-1 [&>span]:text-left">
            {selectedShopOption ? (
              <div className="flex min-w-0 items-center gap-2">
                {renderShopTypeBadge(selectedShopOption)}
                <span className="truncate text-sm">{selectedShopOption.name}</span>
              </div>
            ) : (
              <SelectValue placeholder="All accounts" />
            )}
          </SelectTrigger>
            <SelectContent>
                <SelectItem value="__all__" textValue="All accounts">All accounts</SelectItem>
                {shopOptions.map((shop) => (
                <SelectItem key={shop.id} value={shop.name} textValue={shop.name}>
                  <div className="flex min-w-0 items-center gap-2">
                    {renderShopTypeBadge(shop)}
                    <span className="truncate">{shop.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        <Input
          type="search"
          placeholder="Search order number or product name..."
          value={draftSearchFilter}
          onChange={(event) => setDraftSearchFilter(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              handleApplyFilters();
            }
          }}
        />
        <Select value={draftDateFilterMode} onValueChange={handleDateFilterModeChange}>
          <SelectTrigger>
            <SelectValue placeholder="Date filter mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="single">Specific date</SelectItem>
            <SelectItem value="range">Date range</SelectItem>
          </SelectContent>
        </Select>
        {draftDateFilterMode === "single" ? (
          <Input
            type="date"
            value={draftSingleDate}
            onChange={(event) => setDraftSingleDate(event.target.value)}
          />
        ) : (
          <>
            <Input
              type="date"
              value={draftDateFrom}
              onChange={(event) => setDraftDateFrom(event.target.value)}
            />
            <Input
              type="date"
              value={draftDateTo}
              onChange={(event) => setDraftDateTo(event.target.value)}
            />
          </>
        )}
        <Button onClick={handleApplyFilters}>Submit</Button>
        <Button variant="outline" onClick={handleClearFilters}>
          Clear Filters
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-12 text-center">Loading orders...</div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center">
              <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
              <h3 className="text-lg font-medium">No orders found</h3>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1320px]">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="w-12 px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        aria-label="Select all visible orders"
                        checked={allVisibleOrdersSelected}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setSelectedOrderNumbers((current) => {
                            if (checked) {
                              return Array.from(new Set([...current, ...visibleOrderNumbers]));
                            }
                            return current.filter((value) => !visibleOrderNumbers.includes(value));
                          });
                        }}
                      />
                    </th>
                    <th className="px-3 py-3 text-left">Order ID</th>
                    <th className="px-3 py-3 text-left">Account</th>
                    <th className="px-3 py-3 text-left">Date</th>
                    <th className="px-3 py-3 text-left">Customer & Address</th>
                    <th className="px-3 py-3 text-left">Item</th>
                    <th className="px-3 py-3 text-left">Order Note</th>
                    <th className="px-3 py-3 text-left">Subtotal</th>
                    <th className="px-3 py-3 text-left">Shipping</th>
                    <th className="px-3 py-3 text-left">Total</th>
                    <th className="px-3 py-3 text-left">Status</th>
                    <th className="px-3 py-3 text-left">Tracking</th>
                    <th className="px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((order) => {
                    const firstItem = order.items?.[0];
                    const accountName = order.shop_name || firstItem?.shop || "-";
                    const addressLines = formatAddress(order.customer_address);
                    const [customerName, ...addressRest] = addressLines;
                    const orderTime = formatOrderTime(order);
                    const orderNotes = buildOrderNoteLines(order);
                    const subtotalValue = parseMoney(order.subtotal);
                    const shippingValue = parseMoney(order.shipping_cost);
                    const totalValue = parseMoney(order.order_total);

                    return (
                      <tr key={order.order_number} className="border-b align-top hover:bg-muted/30">
                        <td className="px-3 py-4 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Select order ${order.order_number}`}
                            checked={selectedOrderNumbers.includes(order.order_number)}
                            onChange={(event) =>
                              toggleOrderSelection(order.order_number, event.target.checked)
                            }
                          />
                        </td>
                        <td className="px-3 py-4 font-mono text-sm">{order.order_number}</td>
                        <td className="px-3 py-4 text-sm">{accountName}</td>
                        <td className="px-3 py-4 text-sm">
                          <div>{orderTime.primary || "-"}</div>
                          {orderTime.secondary && (
                            <div className="text-muted-foreground">{orderTime.secondary}</div>
                          )}
                        </td>
                        <td className="px-3 py-4 text-sm">
                          <div className="font-medium">{customerName || "-"}</div>
                          <div className="space-y-0.5 text-muted-foreground">
                            {addressRest.map((line) => (
                              <div key={`${order.order_number}-${line}`}>{line}</div>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-4 text-sm">
                          <div className="font-medium break-words">{firstItem?.product_name || "-"}</div>
                          <div className="mt-1 flex flex-wrap gap-1 text-xs text-muted-foreground">
                            {firstItem?.type_size && (
                              <span className="rounded bg-muted px-1.5 py-0.5">{firstItem.type_size}</span>
                            )}
                            {firstItem?.color && (
                              <span className="rounded bg-muted px-1.5 py-0.5">{firstItem.color}</span>
                            )}
                          </div>
                          {order.items?.length > 1 && (
                            <div className="mt-1 text-xs text-muted-foreground">
                              +{order.items.length - 1} more items
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-4 text-sm text-muted-foreground">
                          {orderNotes.length > 0 && (
                            <div className="space-y-1">
                              {orderNotes.map((line) => (
                                <div key={`${order.order_number}-${line}`}>{line}</div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-4 text-sm">{formatCurrency(subtotalValue)}</td>
                        <td className="px-3 py-4 text-sm">{formatCurrency(shippingValue)}</td>
                        <td className="px-3 py-4 text-sm">{formatCurrency(totalValue)}</td>
                        <td className="px-3 py-4">{statusBadge(order.status)}</td>
                        <td className="px-3 py-4">{trackingBadge(order)}</td>
                        <td className="px-3 py-4 text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => handleAddTracking(order)}>
                              <Truck className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(order)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between border-t px-4 py-4">
            <div className="text-sm text-muted-foreground">
              Total: {total} orders
              {selectedOrderNumbers.length > 0 ? ` • Selected: ${selectedOrderNumbers.length}` : ""}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Page size</span>
                <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
                  <SelectTrigger className="h-8 w-[90px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page === 1}>
                Previous
              </Button>
              <div className="text-sm">Page {page} / {totalPages}</div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <OrderEditDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSave={handleSave}
        order={editingOrder}
        loading={saving}
      />
      <AddTrackingDialog
        open={trackingDialogOpen}
        onOpenChange={setTrackingDialogOpen}
        onSave={handleSaveTracking}
        order={editingOrder}
        loading={saving}
      />
    </div>
  );
}
