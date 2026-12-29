import { HEADER_TOP_PADDING_MOBILE } from "@/constants/layout";

export function explorerOverlayPaddingTop(top: number, native: boolean): number {
  return top + (native || top > 0 ? HEADER_TOP_PADDING_MOBILE : 0);
}
