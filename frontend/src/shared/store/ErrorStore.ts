import { NotificationStore } from './NotificationStore.js';

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: Record<string, unknown>;
}

export type ErrorHandler = (error: ApiError) => boolean | void;

export class ErrorStore {
  private static instance: ErrorStore;
  private notificationStore: NotificationStore;
  private errorHandlers: Map<string, ErrorHandler> = new Map();
  private globalHandler?: ErrorHandler;

  static getInstance(): ErrorStore {
    if (!ErrorStore.instance) {
      ErrorStore.instance = new ErrorStore();
    }
    return ErrorStore.instance;
  }

  private constructor() {
    this.notificationStore = NotificationStore.getInstance();
    this.setupGlobalErrorHandler();
  }

  private setupGlobalErrorHandler(): void {
    window.addEventListener('unhandledrejection', (event) => {
      console.error('Unhandled promise rejection:', event.reason);
      // Use parseApiError to get a more structured error object from the raw reason
      const apiError = this.parseApiError(event.reason);
      this.handleError(apiError);
    });

    window.addEventListener('error', (event) => {
      console.error('Global error:', event.error);
      // Use parseApiError to get a more structured error object from the raw error
      const apiError = this.parseApiError(event.error);
      this.handleError(apiError);
    });
  }

  setGlobalHandler(handler: ErrorHandler): void {
    this.globalHandler = handler;
  }

  addHandler(errorType: string, handler: ErrorHandler): void {
    this.errorHandlers.set(errorType, handler);
  }

  removeHandler(errorType: string): void {
    this.errorHandlers.delete(errorType);
  }

  handleError(error: ApiError, errorType?: string): void {
    let handled = false;

    if (errorType && this.errorHandlers.has(errorType)) {
      const handler = this.errorHandlers.get(errorType)!;
      const result = handler(error);
      handled = result === true;
    }

    if (!handled && this.globalHandler) {
      const result = this.globalHandler(error);
      handled = result === true;
    }

    if (!handled) {
      this.showDefaultError(error);
    }
  }

  private showDefaultError(error: ApiError): void {
    const message = this.formatErrorMessage(error);
    this.notificationStore.error(message);
  }

  private formatErrorMessage(error: ApiError): string {
    if (error.status) {
      switch (error.status) {
        case 400:
          return error.message || 'Invalid request';
        case 401:
          return 'Authentication required. Please log in.';
        case 403:
          return 'Access denied. You do not have permission to perform this action.';
        case 404:
          return 'The requested resource was not found.';
        case 409:
          return error.message || 'Conflict detected. The operation could not be completed.';
        case 422:
          return error.message || 'Validation failed. Please check your input.';
        case 429:
          return 'Too many requests. Please wait and try again.';
        case 500:
          return 'Server error. Please try again later.';
        case 503:
          return 'Service temporarily unavailable. Please try again later.';
        default:
          return error.message || `Error ${error.status}: Something went wrong`;
      }
    }

    return error.message || 'An unexpected error occurred';
  }

  /**
   * Attempts to parse a JSON string into an ApiError structure.
   * Returns null if parsing fails or the JSON doesn't contain relevant fields.
   */
  private _parseJsonIntoApiError(jsonString: string): ApiError | null {
    try {
      const parsed = JSON.parse(jsonString) as Record<string, unknown>;
      let message: string;

      // Prioritize 'error' field, then 'message' field, then fallback
      if (typeof parsed.error === 'string' && parsed.error) {
        message = parsed.error;
      } else if (typeof parsed.message === 'string' && parsed.message) {
        message = parsed.message;
      } else {
        message = 'An error occurred from JSON data';
      }

      return {
        message: message,
        status: typeof parsed.status === 'number' ? parsed.status : undefined,
        code: typeof parsed.code === 'string' ? parsed.code : undefined,
        details: parsed
      };
    } catch {
      return null;
    }
  }

  /**
   * Converts an unknown error type into a standardized ApiError object.
   * This method is more robust, handling Response objects, structured Error objects,
   * JSON strings, and plain strings.
   */
  parseApiError(error: unknown): ApiError {
    if (error instanceof Response) {
      return {
        message: `HTTP ${error.status}: ${error.statusText}`,
        status: error.status
      };
    }

    // Check if the error object itself already has ApiError-like properties
    // This handles custom error classes or structured errors from libraries (e.g., AxiosError)
    if (typeof error === 'object' && error !== null) {
      const potentialApiError = error as Partial<ApiError>;
      if (typeof potentialApiError.message === 'string' && potentialApiError.message) {
        // If it has a message and optionally status/code of correct types, treat it as an ApiError
        if ((potentialApiError.status === undefined || typeof potentialApiError.status === 'number') &&
            (potentialApiError.code === undefined || typeof potentialApiError.code === 'string')) {
          return {
            message: potentialApiError.message,
            status: potentialApiError.status,
            code: potentialApiError.code,
            // Prefer existing details, otherwise include the original object for debugging
            details: potentialApiError.details || (error as Record<string, unknown>)
          };
        }
      }

      // If it's an Error object, try parsing its message as JSON
      if (error instanceof Error) {
        const parsedFromJson = this._parseJsonIntoApiError(error.message);
        if (parsedFromJson) {
          return parsedFromJson;
        }
        // Fallback for generic Error, include original error in details for debugging
        return {
          message: error.message,
          details: { originalError: error }
        };
      }
    }

    // If it's a string, try parsing it as JSON
    if (typeof error === 'string') {
      const parsedFromJson = this._parseJsonIntoApiError(error);
      if (parsedFromJson) {
        return parsedFromJson;
      }
      // Fallback for plain string
      return {
        message: error
      };
    }

    // Default case for truly unknown errors, include original error in details
    return {
      message: 'An unknown error occurred',
      details: { originalError: error }
    };
  }

  logError(error: ApiError, context?: string): void {
    console.error(`${context ? `[${context}] ` : ''}Error:`, {
      message: error.message,
      status: error.status,
      code: error.code,
      details: error.details
    });
  }
}
