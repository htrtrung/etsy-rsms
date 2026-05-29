"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";

interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
  size?: "default" | "sm" | "xs";
}

const sizeClasses = {
  default: "h-8 w-8",
  sm: "h-6 w-6",
  xs: "h-4 w-4",
};

const iconSizeClasses = {
  default: "h-4 w-4",
  sm: "h-3 w-3",
  xs: "h-3 w-3",
};

export function CopyButton({ value, label, className, size = "sm" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      // Try modern clipboard API first (requires HTTPS)
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        setCopied(true);
      } else {
        // Fallback to document.execCommand for HTTP contexts
        await copyTextFallback(value);
        setCopied(true);
      }

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  // Fallback method for non-HTTPS environments
  const copyTextFallback = (text: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      // Create a temporary textarea element
      const textArea = document.createElement("textarea");
      textArea.value = text;

      // Make it visible but positioned off-screen (better for focus)
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      textArea.style.top = "-9999px";
      textArea.style.opacity = "0";
      textArea.style.pointerEvents = "none";
      textArea.style.zIndex = "-1";

      // Remove readonly to allow proper selection
      textArea.removeAttribute("readonly");
      textArea.setAttribute("aria-hidden", "true");

      // Add to DOM
      document.body.appendChild(textArea);

      try {
        // Force focus on the textarea
        textArea.focus();

        // Select the text with multiple methods for better compatibility
        textArea.select();
        textArea.setSelectionRange(0, text.length);

        // For mobile devices
        if (navigator.userAgent.match(/ipad|ipod|iphone/i)) {
          const range = document.createRange();
          range.selectNodeContents(textArea);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
          textArea.setSelectionRange(0, 999999);
        }

        // Copy using execCommand
        const successful = document.execCommand("copy");

        if (!successful) {
          throw new Error("execCommand copy returned false");
        }

        resolve();
      } catch (error) {
        reject(error);
      } finally {
        // Clean up
        document.body.removeChild(textArea);
      }
    });
  };

  return (
    <Tooltip content={copied ? "Copied!" : `Copy ${label || "text"}`}>
      <Button
        variant="ghost"
        size="sm"
        className={`${sizeClasses[size]} p-0 hover:bg-muted ${className}`}
        onClick={handleCopy}
      >
        {copied ? (
          <Check className={`${iconSizeClasses[size]} text-green-600`} />
        ) : (
          <Copy className={`${iconSizeClasses[size]} text-muted-foreground`} />
        )}
      </Button>
    </Tooltip>
  );
}
