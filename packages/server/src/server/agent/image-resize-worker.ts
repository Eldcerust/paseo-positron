import { parentPort, workerData } from "node:worker_threads";
import { decodeAndClamp, type ResizeJob } from "./preprocess-image.js";

const job: ResizeJob = workerData;
const input = Buffer.from(job.input.buffer, job.input.byteOffset, job.input.byteLength);
const result = await decodeAndClamp({ ...job, input });
parentPort!.postMessage(result, []);
