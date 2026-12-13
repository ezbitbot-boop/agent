import type { AnySchema, JSONSchemaType } from "ajv";
import { HarnessError } from "./errors.js";

/** JSON Schema accepted by {@link HoronAgentClient.runStructured}. */
export type StructuredOutputSchema<T = unknown> = JSONSchemaType<T> | AnySchema;

/** A normalized parse or JSON Schema validation problem. */
export interface StructuredValidationIssue {
  /** JSON Pointer path to the invalid value. Empty string means the root. */
  path: string;
  /** Ajv keyword, or `parse` when the text was not valid JSON. */
  keyword: string;
  /** Human-readable validation message. */
  message: string;
  /** Keyword-specific validation metadata from Ajv, when available. */
  params?: Record<string, unknown>;
}

/** One model attempt made by `runStructured`. */
export interface StructuredOutputAttempt {
  /** One-based attempt number. */
  attempt: number;
  /** Raw assistant text produced for this attempt. */
  text: string;
  /** Empty for the successful attempt. */
  errors: StructuredValidationIssue[];
}

export function formatIssue(issue: StructuredValidationIssue): string {
  const path = issue.path || "/";
  return `${path} ${issue.message}`;
}

/** Raised after all bounded structured-output attempts fail validation. */
export class StructuredOutputError extends HarnessError {
  readonly attempts: StructuredOutputAttempt[];
  readonly validationErrors: StructuredValidationIssue[];
  readonly lastText: string;

  constructor(attempts: StructuredOutputAttempt[]) {
    const last = attempts[attempts.length - 1];
    const count = attempts.length;
    const summary = last?.errors.map(formatIssue).join("; ") || "no structured output attempts ran";
    super(
      "structured_output_invalid",
      `model did not produce valid structured output after ${count} attempt${count === 1 ? "" : "s"}: ${summary}`,
    );
    this.name = "StructuredOutputError";
    this.attempts = attempts;
    this.validationErrors = last?.errors ?? [];
    this.lastText = last?.text ?? "";
  }
}
