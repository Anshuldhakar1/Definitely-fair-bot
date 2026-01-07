export class EnvVarError extends Error {
  public readonly variable: string;

  constructor(variable: string, message?: string) {
    super(message ?? `Invalid or missing environment variable: ${variable}`);
    this.name = "EnvValidationError";
    this.variable = variable;
  }
}

