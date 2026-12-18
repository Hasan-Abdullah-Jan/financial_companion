/** Public origin used for canonical URLs, sitemap and share images. Set NEXT_PUBLIC_SITE_URL in production. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "Financial Companion";
export const TAGLINE = "Understand your money, everywhere.";
