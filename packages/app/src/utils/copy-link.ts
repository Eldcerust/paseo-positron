import * as Clipboard from "expo-clipboard";
import { mobileBridge } from "./ios-bridge";

export async function copyLink(url: string): Promise<void> {
  if (mobileBridge && /^https?:\/\//i.test(url)) {
    await mobileBridge.invoke("copy_link_url", { url });
    return;
  }
  await Clipboard.setStringAsync(url);
}
