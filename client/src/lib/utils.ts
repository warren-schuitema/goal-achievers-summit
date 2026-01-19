import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format a date string in UTC to avoid timezone shift issues.
 * Dates stored as "2026-05-08 00:00:00" should display as "May 8, 2026"
 * regardless of the user's local timezone.
 */
export function formatDateUTC(dateString: string, formatStr: "full" | "short" | "monthDay" = "full"): string {
  const date = new Date(dateString);
  const months = ["January", "February", "March", "April", "May", "June", 
                  "July", "August", "September", "October", "November", "December"];
  const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", 
                       "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const year = date.getUTCFullYear();
  
  switch (formatStr) {
    case "short":
      return `${shortMonths[month]} ${day}, ${year}`;
    case "monthDay":
      return `${months[month]} ${day}`;
    case "full":
    default:
      return `${months[month]} ${day}, ${year}`;
  }
}
