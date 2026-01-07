export class RollError extends Error {
    public readonly variable: string;

    constructor(variable: string, message?: string) {
        super(message);
        this.variable = variable;
        this.name = "RollError";
        Error.captureStackTrace(this, RollError);
    }
}

