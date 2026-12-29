/**
 * Shared OpenAPI 3.1 / JSON Schema validator for mock-vs-contract parity checks (`scripts/check-contract.mjs`)
 * and stateful differential tests (`mock/differential.test.ts`).
 *
 * Validates nested object schemas, required fields, types, enums, arrays, allOf/anyOf/oneOf, $ref,
 * and `{ error: { code, message } }` error envelopes.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface OpenApiSchema {
  $ref?: string;
  type?: string | string[];
  nullable?: boolean;
  enum?: unknown[];
  const?: unknown;
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
  additionalProperties?: boolean | OpenApiSchema;
  items?: OpenApiSchema;
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  format?: string;
  allOf?: OpenApiSchema[];
  anyOf?: OpenApiSchema[];
  oneOf?: OpenApiSchema[];
  description?: string;
}

export interface OpenApiOperation {
  responses?: Record<
    string,
    {
      description?: string;
      content?: Record<string, { schema?: OpenApiSchema }>;
    }
  >;
}

export interface OpenApiSpec {
  openapi: string;
  info: { title: string; version: string; description?: string };
  servers?: Array<{ url: string }>;
  components?: {
    securitySchemes?: Record<string, unknown>;
    schemas?: Record<string, OpenApiSchema>;
  };
  paths: Record<string, Record<string, OpenApiOperation>>;
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_SNAPSHOT_PATH = path.resolve(HERE, "../../../packages/api-types/openapi.snapshot.json");

/** Load the checked-in sanitized public OpenAPI snapshot from `packages/api-types/openapi.snapshot.json`. */
export function loadOpenApiSnapshot(snapshotPath = DEFAULT_SNAPSHOT_PATH): OpenApiSpec {
  return JSON.parse(fs.readFileSync(snapshotPath, "utf8")) as OpenApiSpec;
}

/** Strip admin endpoints and admin security schemes from a public OpenAPI document. */
export function sanitizePublicOpenApi(raw: OpenApiSpec): OpenApiSpec {
  const paths: OpenApiSpec["paths"] = {};
  for (const k of Object.keys(raw.paths ?? {}).sort()) {
    if (k === "/admin" || k.startsWith("/admin/")) continue;
    paths[k] = raw.paths[k]!;
  }
  const securitySchemes: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw.components?.securitySchemes ?? {})) {
    if (k === "admin") continue;
    securitySchemes[k] = v;
  }
  const schemas: Record<string, OpenApiSchema> = {};
  for (const k of Object.keys(raw.components?.schemas ?? {}).sort()) {
    schemas[k] = raw.components!.schemas![k]!;
  }
  return {
    openapi: raw.openapi,
    info: raw.info,
    ...(raw.servers ? { servers: raw.servers } : {}),
    components: {
      securitySchemes,
      schemas,
    },
    paths,
  };
}

/** Resolve a local `#/components/schemas/...` reference. */
export function resolveRef(spec: OpenApiSpec, schema: OpenApiSchema | undefined, seen = new Set<string>()): OpenApiSchema | undefined {
  if (!schema) return undefined;
  if (!schema.$ref) return schema;
  if (seen.has(schema.$ref)) return undefined;
  const parts = schema.$ref.replace(/^#\//, "").split("/");
  let cur: unknown = spec;
  for (const part of parts) {
    if (cur && typeof cur === "object" && part in cur) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  const next = new Set(seen);
  next.add(schema.$ref);
  return resolveRef(spec, cur as OpenApiSchema, next);
}

/** Flatten allOf object schemas into one merged view of properties and required keys. */
export function mergeAllOf(spec: OpenApiSpec, schema: OpenApiSchema | undefined, seen = new Set<string>()): OpenApiSchema | undefined {
  const r = resolveRef(spec, schema, seen);
  if (!r?.allOf) return r;
  const parts = r.allOf.map((sub) => mergeAllOf(spec, sub, seen)).filter((x): x is OpenApiSchema => Boolean(x));
  const merged: OpenApiSchema = { ...r };
  delete merged.allOf;
  const properties: Record<string, OpenApiSchema> = { ...(r.properties ?? {}) };
  const required = new Set<string>(r.required ?? []);
  for (const p of parts) {
    if (p.type && !merged.type) merged.type = p.type;
    if (p.properties) Object.assign(properties, p.properties);
    for (const req of p.required ?? []) required.add(req);
    if (p.additionalProperties !== undefined && merged.additionalProperties === undefined) {
      merged.additionalProperties = p.additionalProperties;
    }
  }
  if (Object.keys(properties).length > 0) merged.properties = properties;
  if (required.size > 0) merged.required = [...required];
  return merged;
}

function isIsoDateTime(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
}

function typeMatches(expected: string, value: unknown): boolean {
  switch (expected) {
    case "null":
      return value === null;
    case "boolean":
      return typeof value === "boolean";
    case "integer":
      return typeof value === "number" && Number.isInteger(value);
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "string":
      return typeof value === "string";
    case "array":
      return Array.isArray(value);
    case "object":
      return typeof value === "object" && value !== null && !Array.isArray(value);
    default:
      return true;
  }
}

function describeValue(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return `array(${value.length})`;
  if (typeof value === "string") return JSON.stringify(value.length > 40 ? `${value.slice(0, 37)}...` : value);
  if (typeof value === "object") return `object{${Object.keys(value as Record<string, unknown>).slice(0, 6).join(",")}}`;
  return String(value);
}

/**
 * Recursively validate `value` against an OpenAPI 3.1 schema.
 * Returns an array of error messages (empty means valid).
 */
export function validateValue(
  spec: OpenApiSpec,
  rawSchema: OpenApiSchema | undefined,
  value: unknown,
  at = "$",
  depth = 0,
): string[] {
  if (!rawSchema || depth > 24) return [];
  const schema = resolveRef(spec, rawSchema);
  if (!schema) return [];

  if (schema.nullable && value === null) return [];

  if (schema.allOf) {
    const errors: string[] = [];
    for (const sub of schema.allOf) {
      errors.push(...validateValue(spec, sub, value, at, depth + 1));
    }
    const rest: OpenApiSchema = { ...schema };
    delete rest.allOf;
    if (rest.type || rest.properties || rest.required || rest.enum || rest.items) {
      errors.push(...validateValue(spec, rest, value, at, depth + 1));
    }
    return errors;
  }

  if (schema.anyOf || schema.oneOf) {
    const branches = schema.anyOf ?? schema.oneOf ?? [];
    let bestErrors: string[] | null = null;
    for (const branch of branches) {
      const errs = validateValue(spec, branch, value, at, depth + 1);
      if (errs.length === 0) return [];
      if (!bestErrors || errs.length < bestErrors.length) bestErrors = errs;
    }
    return bestErrors && bestErrors.length > 0 ? bestErrors : [`${at}: did not match any allowed schema variant (got ${describeValue(value)})`];
  }

  if ("const" in schema && value !== schema.const) {
    return [`${at}: expected ${JSON.stringify(schema.const)}, got ${describeValue(value)}`];
  }

  if (schema.enum && !schema.enum.includes(value)) {
    return [`${at}: expected one of [${schema.enum.map((x) => JSON.stringify(x)).join(", ")}], got ${describeValue(value)}`];
  }

  const allowedTypes = schema.type ? (Array.isArray(schema.type) ? schema.type : [schema.type]) : [];
  if (allowedTypes.length > 0) {
    if (!allowedTypes.some((t) => typeMatches(t, value))) {
      return [`${at}: expected ${allowedTypes.join("|")}, got ${describeValue(value)}`];
    }
  }

  if (value === null || value === undefined) return [];

  if (typeof value === "number") {
    const errs: string[] = [];
    if (typeof schema.minimum === "number" && value < schema.minimum) {
      errs.push(`${at}: ${value} < minimum ${schema.minimum}`);
    }
    if (typeof schema.maximum === "number" && value > schema.maximum) {
      errs.push(`${at}: ${value} > maximum ${schema.maximum}`);
    }
    return errs;
  }

  if (typeof value === "string") {
    const errs: string[] = [];
    if (typeof schema.minLength === "number" && value.length < schema.minLength) {
      errs.push(`${at}: string length ${value.length} < minLength ${schema.minLength}`);
    }
    if (typeof schema.maxLength === "number" && value.length > schema.maxLength) {
      errs.push(`${at}: string length ${value.length} > maxLength ${schema.maxLength}`);
    }
    if (schema.format === "date-time" && !isIsoDateTime(value)) {
      errs.push(`${at}: invalid ISO date-time ${describeValue(value)}`);
    }
    return errs;
  }

  if (Array.isArray(value)) {
    const errs: string[] = [];
    if (typeof schema.minItems === "number" && value.length < schema.minItems) {
      errs.push(`${at}: array length ${value.length} < minItems ${schema.minItems}`);
    }
    if (typeof schema.maxItems === "number" && value.length > schema.maxItems) {
      errs.push(`${at}: array length ${value.length} > maxItems ${schema.maxItems}`);
    }
    if (schema.items) {
      for (let i = 0; i < value.length; i++) {
        errs.push(...validateValue(spec, schema.items, value[i], `${at}[${i}]`, depth + 1));
      }
    }
    return errs;
  }

  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const errs: string[] = [];
    for (const req of schema.required ?? []) {
      if (!(req in obj) || obj[req] === undefined) {
        errs.push(`${at}: missing required field "${req}"`);
      }
    }
    const props = schema.properties ?? {};
    for (const [k, propSchema] of Object.entries(props)) {
      if (k in obj && obj[k] !== undefined) {
        errs.push(...validateValue(spec, propSchema, obj[k], `${at}.${k}`, depth + 1));
      }
    }
    if (schema.additionalProperties === false) {
      for (const k of Object.keys(obj)) {
        if (!(k in props)) errs.push(`${at}: unexpected property "${k}"`);
      }
    } else if (schema.additionalProperties && typeof schema.additionalProperties === "object") {
      for (const [k, v] of Object.entries(obj)) {
        if (!(k in props)) {
          errs.push(...validateValue(spec, schema.additionalProperties, v, `${at}.${k}`, depth + 1));
        }
      }
    }
    return errs;
  }

  return [];
}

/** Validate an API error payload `{ error: { code, message } }` against OpenAPI's `Error` schema. */
export function validateErrorEnvelope(
  spec: OpenApiSpec,
  body: unknown,
  expectedCode?: string,
  at = "$",
): string[] {
  const errorSchema = spec.components?.schemas?.Error;
  const errs = validateValue(spec, errorSchema, body, at);
  if (errs.length > 0) return errs;
  const errObj = (body as { error?: { code?: string; message?: string } })?.error;
  if (!errObj || typeof errObj.message !== "string" || errObj.message.trim().length === 0) {
    errs.push(`${at}.error.message: must be a non-empty string`);
  }
  if (expectedCode && errObj?.code !== expectedCode) {
    errs.push(`${at}.error.code: expected "${expectedCode}", got ${JSON.stringify(errObj?.code)}`);
  }
  return errs;
}

/** Find the OpenAPI response schema for `(method, specPath, status)`. */
export function responseSchemaFor(
  spec: OpenApiSpec,
  method: string,
  specPath: string,
  status: number,
): { opExists: boolean; schema?: OpenApiSchema } {
  const op = spec.paths[specPath]?.[method.toLowerCase()];
  if (!op) return { opExists: false };
  const byStatus = op.responses?.[String(status)]?.content?.["application/json"]?.schema;
  if (byStatus) return { opExists: true, schema: byStatus };
  if (status >= 400) {
    const fallback = op.responses?.default?.content?.["application/json"]?.schema ?? spec.components?.schemas?.Error;
    return { opExists: true, schema: fallback };
  }
  return { opExists: true };
}

/** Validate a `(method, specPath, status, body)` response against the OpenAPI document. */
export function validateOperationResponse(
  spec: OpenApiSpec,
  method: string,
  specPath: string,
  status: number,
  body: unknown,
  expectedErrorCode?: string,
): string[] {
  const { opExists, schema } = responseSchemaFor(spec, method, specPath, status);
  if (!opExists) return [`${method.toUpperCase()} ${specPath}: operation not found in OpenAPI document`];
  if (status === 204) return [];
  if (status >= 400) {
    return validateErrorEnvelope(spec, body, expectedErrorCode, `${method.toUpperCase()} ${specPath} (${status})`);
  }
  if (!schema) return [];
  return validateValue(spec, schema, body, `${method.toUpperCase()} ${specPath} (${status})`);
}
