"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import type { EtsyOrder, EtsyOrderUpdate } from "@/types";

interface OrderEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: EtsyOrderUpdate) => Promise<void>;
  order?: EtsyOrder | null;
  loading?: boolean;
}

export function OrderEditDialog({
  open,
  onOpenChange,
  onSave,
  order,
  loading = false,
}: OrderEditDialogProps) {
  const [trackingNumber, setTrackingNumber] = useState("");
  const [orderStatus, setOrderStatus] = useState<"processing" | "shipping" | "done" | "refund">("processing");

  const canRefund = useMemo(() => (order?.status || "").toLowerCase() === "done", [order]);

  useEffect(() => {
    setTrackingNumber(order?.tracking_number || "");
    const normalized = (order?.status || "processing").toLowerCase();
    if (normalized === "done" || normalized === "shipping" || normalized === "processing" || normalized === "refund") {
      setOrderStatus(normalized);
    } else {
      setOrderStatus("processing");
    }
  }, [order, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const update: EtsyOrderUpdate = {
      tracking_number: trackingNumber || null,
      tracking_status: order?.tracking_status || null,
      order_status: orderStatus,
    };

    if (trackingNumber && orderStatus === "processing") {
      update.order_status = "shipping";
    }

    if (update.order_status === "refund" && !canRefund) {
      update.order_status = orderStatus === "refund" ? "done" : orderStatus;
    }

    await onSave(update);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Update Order</DialogTitle>
        </DialogHeader>

        {order && (
          <div className="space-y-2 rounded border p-3 text-sm">
            <div>
              Order: <span className="font-mono">{order.order_number}</span>
            </div>
            <div>Created: {order.created_at || "-"}</div>
            <div className="flex items-center gap-2">
              Order Status: <Badge variant="secondary">{order.status}</Badge>
            </div>
            <div>Tracking Status: {order.tracking_status || "-"}</div>
            <div>Items: {order.items?.length || 0}</div>
            {order.items && order.items.length > 0 && (
              <div className="space-y-2">
                {order.items.map((item, index) => (
                  <div key={item.id || `${order.order_number}-${index}`} className="rounded bg-muted/40 p-2">
                    <div className="font-medium">
                      Item {index + 1}: {item.product_name || "-"}
                    </div>
                    {item.personalize && (
                      <div className="mt-1 whitespace-pre-wrap text-muted-foreground">
                        Personalization: {item.personalize}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tracking_number">Tracking Number</Label>
            <Input
              id="tracking_number"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="Enter tracking number"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="order_status">Order Status</Label>
            <select
              id="order_status"
              value={orderStatus}
              onChange={(e) => setOrderStatus(e.target.value as "processing" | "shipping" | "done" | "refund")}
              className="w-full rounded-md border px-3 py-2 text-sm"
            >
              <option value="processing">processing</option>
              <option value="shipping">shipping</option>
              <option value="done">done</option>
              <option value="refund" disabled={!canRefund}>
                refund {!canRefund ? "(only after done)" : ""}
              </option>
            </select>
            {!canRefund && (
              <p className="text-xs text-muted-foreground">
                Refund chi duoc chon khi order_status hien tai la done.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
