import { brandIcon } from "@/lib/brandIcon";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return brandIcon(512, 96);
}
