import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateFarmerId(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  const usedChars = new Set();

  while (result.length < 8) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    const char = chars[randomIndex];

    if (!usedChars.has(char)) {
      result += char;
      usedChars.add(char);
    }
  }

  return result;
}
