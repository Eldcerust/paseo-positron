import { expect, test } from "bun:test";
import {
  ImageDecodeError,
  preprocessImage,
} from "../packages/server/src/server/agent/preprocess-image";
import { readImageDimensions } from "../packages/server/src/server/agent/image-dimensions";

const image = {
  mimeType: "image/png",
  data: "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAECAIAAAA8r+mnAAAAFUlEQVQI12NkYPjPgA0wMeAApEsAAGKTAQe3PreKAAAAAElFTkSuQmCC",
};

test("Bun skips the worker for small images and recovers after a failed resize", async () => {
  expect(await preprocessImage({ image })).toBe(image);
  const limits = { maxDimension: 4 };
  const invalid = { ...image, data: image.data.slice(0, 32) };
  const failed = preprocessImage({ image: invalid, limits });
  const next = preprocessImage({ image, limits });
  await expect(failed).rejects.toBeInstanceOf(ImageDecodeError);
  const result = await next;
  expect(readImageDimensions(Buffer.from(result.data, "base64"))).toEqual({ width: 4, height: 2 });
});
