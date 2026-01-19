import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format a date string or Date object in UTC to avoid timezone shift issues.
 * Dates stored as "2026-05-08 00:00:00" should display as "May 8, 2026"
 * regardless of the user's local timezone.
 */
export function formatDateUTC(dateInput: string | Date, formatStr: "full" | "short" | "monthDay" | "weekdayFull" = "full"): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const months = ["January", "February", "March", "April", "May", "June", 
                  "July", "August", "September", "October", "November", "December"];
  const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", 
                       "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const year = date.getUTCFullYear();
  const weekday = date.getUTCDay();
  
  switch (formatStr) {
    case "short":
      return `${shortMonths[month]} ${day}, ${year}`;
    case "monthDay":
      return `${months[month]} ${day}`;
    case "weekdayFull":
      return `${weekdays[weekday]}, ${months[month]} ${day}, ${year}`;
    case "full":
    default:
      return `${months[month]} ${day}, ${year}`;
  }
}
