import AsyncStorage from "@react-native-async-storage/async-storage";

import { mobileBridge } from "../utils/ios-bridge";

if (mobileBridge) {
  const native = mobileBridge;
  const original = { ...AsyncStorage };
  const durable = (key: string) =>
    /^(?:@paseo:|paseo[:_-]|sidebar-|workspace-layout-state$|panel-state$)/.test(key) &&
    !key.startsWith("@paseo:replica-cache");
  const tails = new Map<string, Promise<unknown>>();
  function serial<T>(key: string, work: () => Promise<T>): Promise<T> {
    const task = (tails.get(key) ?? Promise.resolve()).then(work, work);
    tails.set(key, task);
    const releaseKey = () => {
      if (tails.get(key) === task) tails.delete(key);
    };
    void task.then(releaseKey, releaseKey);
    return task;
  }
  const read = (key: string) =>
    serial(key, async () => {
      const legacy = await original.getItem(key).catch(() => null);
      try {
        return await native.invoke<string | null>("preference", {
          key,
          value: legacy,
          writing: false,
        });
      } catch (error) {
        if (legacy !== null) return legacy;
        throw error;
      }
    });
  const write = (key: string, value: string | null) =>
    serial(key, async () => {
      await native.invoke("preference", { key, value, writing: true });
      // Keep the old client usable on downgrade, even when WebKit has a smaller quota.
      await (value === null ? original.removeItem(key) : original.setItem(key, value)).catch(
        () => {},
      );
    });
  // Preserve AsyncStorage’s optional callbacks alongside its promise API.
  AsyncStorage.getItem = (key, notify) => {
    if (!durable(key)) return original.getItem(key, notify);
    const result = read(key);
    if (notify)
      void result.then(
        (value) => notify(null, value),
        (err) => notify(err),
      );
    return result;
  };
  AsyncStorage.setItem = (key, value, notify) => {
    if (!durable(key)) return original.setItem(key, value, notify);
    const result = write(key, value);
    if (notify)
      void result.then(
        () => notify(null),
        (err) => notify(err),
      );
    return result;
  };
  AsyncStorage.removeItem = (key, notify) => {
    if (!durable(key)) return original.removeItem(key, notify);
    const result = write(key, null);
    if (notify)
      void result.then(
        () => notify(null),
        (err) => notify(err),
      );
    return result;
  };
  // Capture existing preferences even when their screen isn't opened during this launch.
  void original
    .getAllKeys()
    .then((keys) => Promise.allSettled(keys.filter(durable).map(read)))
    .catch(() => {});
}
