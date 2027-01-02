import type { AnySchema, ErrorObject } from "ajv";
import { createRequire } from "node:module";
import {
  InterpretingCompiler,
  type CompiledJsonSchema,
  type JsonSchemaCompiler,
  type SchemaValidationError,
} from "./json-schema-interpreter.js";

export {
  compileJsonSchema,
  formatJsonSchemaErrors,
  interpretingMcpJsonSchemaValidator,
  type CompiledJsonSchema,
  type JsonSchemaCompiler,
  type SchemaValidationError,
} from "./json-schema-interpreter.js";

class AjvCompiler implements JsonSchemaCompiler {
  private readonly ajv: import("ajv").Ajv;

  constructor() {
    // Compilation is synchronous. Load Ajv only when this backend is first used.
    const { Ajv } = createRequire(import.meta.url)("ajv") as typeof import("ajv");
    this.ajv = new Ajv({ allErrors: true, strict: false });
  }

  compile(schema: unknown): CompiledJsonSchema {
    const validate = this.ajv.compile(schema as AnySchema);
    return {
      validate: (value) => (validate(value) ? [] : (validate.errors ?? [])),
    };
  }

  errorsText(errors: SchemaValidationError[]): string {
    return this.ajv.errorsText(errors as ErrorObject[]);
  }
}

/** One compiler holds ajv's schema cache, so callers create one per scope as they did with `new Ajv`. */
export function createJsonSchemaCompiler(): JsonSchemaCompiler {
  return process.versions.v8 === "0.0.0" ? new InterpretingCompiler() : new AjvCompiler();
}
