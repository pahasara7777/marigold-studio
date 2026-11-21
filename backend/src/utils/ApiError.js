export class ApiError extends Error {
  constructor(status, message, errorCode = 'ERROR', details) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = true;
  }
  static badRequest(msg = 'Bad request', code = 'BAD_REQUEST', details) {
    return new ApiError(400, msg, code, details);
  }
  static unauthorized(msg = 'Authentication required', code = 'UNAUTHORIZED') {
    return new ApiError(401, msg, code);
  }
  static forbidden(msg = 'You do not have permission', code = 'FORBIDDEN') {
    return new ApiError(403, msg, code);
  }
  static notFound(msg = 'Resource not found', code = 'NOT_FOUND') {
    return new ApiError(404, msg, code);
  }
  static conflict(msg = 'Conflict', code = 'CONFLICT') {
    return new ApiError(409, msg, code);
  }
}
