import AsyncStorage from "@react-native-async-storage/async-storage";

type Invoke = (command: string, args: Record<string, unknown>) => Promise<string | null>;
const native = (globalThis as typeof globalThis & { __TAURI_INTERNALS__?: { invoke: Invoke } }).__TAURI_INTERNALS__;

if (native) {
  const original = { ...AsyncStorage };
  const durable = (key: string) =>
    /^(?:@paseo:|paseo[:_-]|sidebar-|workspace-layout-state$|panel-state$)/.test(key) &&
    !key.startsWith("@paseo:replica-cache");
  const tails = new Map<string, Promise<unknown>>();
  function serial<T>(key: string, work: () => Promise<T>): Promise<T> {
    const task = (tails.get(key) ?? Promise.resolve()).then(work, work);
    tails.set(key, task);
    const done = () => { if (tails.get(key) === task) tails.delete(key); };
    task.then(done, done);
    return task;
  }
  const read = (key: string) => serial(key, async () => {
    const legacy = await original.getItem(key).catch(() => null);
    try {
      return await native.invoke("preference", {key, value: legacy, writing: false});
    } catch (error) {
      if (legacy !== null) return legacy;
      throw error;
    }
  });
  const write = (key: string, value: string | null) => serial(key, async () => {
    await native.invoke("preference", {key, value, writing: true});
    // Keep the old client usable on downgrade, even when WebKit has a smaller quota.
    await (value === null ? original.removeItem(key) : original.setItem(key,value)).catch(() => {});
  });
  AsyncStorage.getItem = (key, cb) => {
    if (!durable(key)) return original.getItem(key,cb);
    const result = read(key);
    if (cb) result.then(value=>cb(null,value),err=>cb(err));
    return result;
  };
  AsyncStorage.setItem = (key, value, cb) => {
    if (!durable(key)) return original.setItem(key,value,cb);
    const result = write(key,value);
    if (cb) result.then(()=>cb(null),err=>cb(err));
    return result;
  };
  AsyncStorage.removeItem = (key, cb) => {
    if (!durable(key)) return original.removeItem(key,cb);
    const result = write(key,null);
    if (cb) result.then(()=>cb(null),err=>cb(err));
    return result;
  };
  // Capture existing preferences even when their screen isn't opened during this launch.
  void original.getAllKeys().then(keys => Promise.allSettled(keys.filter(durable).map(read))).catch(()=>{});
}
