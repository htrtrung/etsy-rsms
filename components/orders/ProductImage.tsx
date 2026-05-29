"use client";

import { useState } from "react";
import { Package, ZoomIn } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface ProductImageProps {
  src?: string;
  alt?: string;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
  showFallbackIcon?: boolean;
}

const sizeClasses = {
  sm: "size-8",
  md: "size-12",
  lg: "size-16",
  xl: "size-20",
  "2xl": "size-24",
};

export function ProductImage({
  src,
  alt = "Product image",
  size = "md",
  className,
  showFallbackIcon = true,
}: ProductImageProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasError, setHasError] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (src && !hasError) {
      setIsModalOpen(true);
    }
  };

  const handleError = () => {
    setHasError(true);
  };

  return (
    <>
      <div className="relative group">
        <Avatar
          className={cn(
            sizeClasses[size],
            src && !hasError ? "cursor-pointer transition-transform hover:scale-105" : "",
            className
          )}
          onClick={handleClick}
        >
          {src && !hasError ? (
            <AvatarImage
              src={src}
              alt={alt}
              className="object-cover"
              onError={handleError}
            />
          ) : null}
          <AvatarFallback className="bg-muted/50">
            {showFallbackIcon ? (
              <Package className="size-4 text-muted-foreground" />
            ) : (
              <span className="text-xs text-muted-foreground">
                {alt.charAt(0).toUpperCase()}
              </span>
            )}
          </AvatarFallback>
        </Avatar>

        {/* Hover overlay for clickable images */}
        {src && !hasError && (
          <div
            className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-full flex items-center justify-center"
            onClick={handleClick}
          >
            <ZoomIn className="size-3 text-white" />
          </div>
        )}
      </div>

      {/* Simple Image Modal */}
      {isModalOpen && src && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setIsModalOpen(false);
          }}
        >
          <div
            className="relative max-w-2xl max-h-full"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={src}
              alt={alt}
              className="max-w-full max-h-[80vh] object-contain rounded-lg"
            />
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsModalOpen(false);
              }}
              className="absolute -top-2 -right-2 bg-white rounded-full p-1 shadow-md hover:bg-gray-100"
            >
              <span className="sr-only">Close</span>
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
