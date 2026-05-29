"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EtsyOrder, EtsyOrderUpdate } from "@/types";

const CARRIER_OPTIONS = ["USPS", "UPS", "FedEx", "DHL", "Other"] as const;

interface AddTrackingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order?: EtsyOrder | null;
  loading?: boolean;
  onSave: (data: EtsyOrderUpdate) => Promise<void>;
}

const toInputDateTimeValue = (value?: string | null) => {
  if (!value) return "";
  const normalized = value.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)) {
    return normalized;
  }
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return "";
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const formatCustomerName = (address?: string | null) => {
  if (!address) return "-";
  const firstLine = address.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
  return firstLine || "-";
};

export function AddTrackingDialog({
  open,
  onOpenChange,
  order,
  loading = false,
  onSave,
}: AddTrackingDialogProps) {
  const [trackingNumber, setTrackingNumber] = useState("");
  const [carrier, setCarrier] = useState("USPS");
  const [shippedAt, setShippedAt] = useState("");

  const customerName = useMemo(() => formatCustomerName(order?.customer_address), [order]);

  useEffect(() => {
    setTrackingNumber(order?.tracking_number || "");
    setCarrier(order?.carrier || "USPS");
    setShippedAt(toInputDateTimeValue(order?.shipped_at));
  }, [order, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: EtsyOrderUpdate = {
      tracking_number: trackingNumber || null,
      carrier: carrier || null,
      shipped_at: shippedAt || null,
      tracking_status: order?.tracking_status || null,
      order_status: trackingNumber ? "shipping" : order?.status || "processing",
    };
    await onSave(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[450px] gap-6 p-6">
        <DialogHeader className="space-y-2">
          <DialogTitle className="text-[32px] leading-none tracking-tight">Add Tracking</DialogTitle>
          <DialogDescription className="text-base">
            Add tracking information for this order
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1">
          <div className="text-[28px] font-medium leading-tight">
            Order: {order?.order_number || "-"}
          </div>
          <div className="text-xl text-slate-500">{customerName}</div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="tracking-number" className="text-xl font-medium">
              Tracking Number
            </Label>
            <Input
              id="tracking-number"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="Enter tracking number"
              className="h-14 rounded-lg text-lg"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="carrier" className="text-xl font-medium">
              Carrier
            </Label>
            <Select value={carrier} onValueChange={setCarrier}>
              <SelectTrigger id="carrier" className="h-14 rounded-lg text-lg">
                <SelectValue placeholder="Select carrier" />
              </SelectTrigger>
              <SelectContent>
                {CARRIER_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="shipped-at" className="text-xl font-medium">
              Shipped At (PST)
            </Label>
            <Input
              id="shipped-at"
              type="datetime-local"
              value={shippedAt}
              onChange={(e) => setShippedAt(e.target.value)}
              className="h-14 rounded-lg text-lg"
            />
            <p className="text-sm text-slate-500">Timezone: Pacific Standard Time (PST/PDT)</p>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-12 rounded-lg px-6 text-base"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" className="h-12 rounded-lg px-6 text-base" disabled={loading}>
              {loading ? "Saving..." : "Save Tracking"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
