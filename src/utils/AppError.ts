export type TErrorDetail = {
    field: string
    message: string
}

class AppError extends Error {
    public readonly statusCode: number;
    public readonly errors: TErrorDetail[] | undefined;

    constructor(statusCode: number, message: string, errors?: TErrorDetail[]) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.errors = errors;
    }
}

export default AppError;
