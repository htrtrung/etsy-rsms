"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EtsyOrder, EtsyOrderUpdate } from "@/types";

const orderSchema = z.object({
  order_status: z.enum(["processing", "shipping", "done", "refund"]).optional(),
  tracking_number: z.string().max(50).optional().or(z.literal("")),
});

type OrderFormData = z.infer<typeof orderSchema>;

interface OrderFormProps {
  order: EtsyOrder;
  onSubmit: (data: EtsyOrderUpdate) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

const carriers = [
  { value: "USPS", label: "USPS" },
  { value: "UPS", label: "UPS" },
  { value: "FedEx", label: "FedEx" },
  { value: "DHL", label: "DHL" },
  { value: "OTHER", label: "Other" },
];

export function OrderForm({ order, onSubmit, onCancel, isLoading }: OrderFormProps) {
  const form = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      order_status:
        order.status === "processing" ||
        order.status === "shipping" ||
        order.status === "done" ||
        order.status === "refund"
          ? order.status
          : "processing",
    
      // fulfillment_status: "",
      tracking_number: order.tracking_number || "",
      // carrier: "",
    },
  });

  const handleSubmit = async (data: OrderFormData) => {
    const submitData: EtsyOrderUpdate = {
      order_status: data.order_status,
      // fulfillment_status: data.fulfillment_status || undefined,
      tracking_number: data.tracking_number || undefined,
      // carrier: data.carrier || undefined,
    };

    await onSubmit(submitData);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <div className="bg-gray-50 p-4 rounded-lg mb-4">
          <h4 className="font-medium mb-2">Order Information</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-500">Order Number:</span>{" "}
              <span className="font-mono">{order.order_number}</span>
            </div>
            <div>
              <span className="text-gray-500">Tracking:</span> {order.tracking_number || "—"}
            </div>
            <div>
              <span className="text-gray-500">Status:</span> {order.status}
            </div>
            <div>
              <span className="text-gray-500">Items:</span> {order.items?.length ?? 0}
            </div>
          </div>
        </div>

        <FormField
          control={form.control}
          name="order_status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Order Status</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="shipping">Shipping</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                  <SelectItem value="refund">Refund</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* <FormField
          control={form.control}
          name="fulfillment_status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Fulfillment Status</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Ready to ship" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        /> */}

        <div className="grid grid-cols-2 gap-4">
          {/* <FormField
            control={form.control}
            name="carrier"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Carrier</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select carrier" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {carriers.map((carrier) => (
                      <SelectItem key={carrier.value} value={carrier.value}>
                        {carrier.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          /> */}

          <FormField
            control={form.control}
            name="tracking_number"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tracking Number</FormLabel>
                <FormControl>
                  <Input placeholder="Enter tracking number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Saving..." : "Update Order"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
