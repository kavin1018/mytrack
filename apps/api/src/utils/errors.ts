class AppError extends Error {
    detail: string;
  
    constructor(detail: string) {
      super();
      this.detail = detail;
    }
  }
  
  class BadRequestError extends AppError {
    statusCode: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.statusCode = 400;
      this.message = 'Bad request.';
    }
  }
  
  class UnauthorizedError extends AppError {
    statusCode: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.statusCode = 401;
      this.message = 'Unauthorized.';
    }
  }
  
  class NotAllowedError extends AppError {
    statusCode: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.statusCode = 402;
      this.message = 'Not Allowed.';
    }
  }
  
  class DuplicateRequestError extends AppError {
    statusCode: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.statusCode = 403;
      this.message = 'Duplicate Request.';
    }
  }
  
  class NotFoundError extends AppError {
    statusCode: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.statusCode = 404;
      this.message = 'Not found.';
    }
  }
  
  class InternalServerError extends AppError {
    statusCode: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.statusCode = 500;
      this.message = 'Internal server error.';
    }
  }
  
  class ServiceUnavailableError extends AppError {
    statusCode: number;
    code: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.statusCode = 503;
      this.code = 50301;
      this.message = 'Service unavailable.';
    }
  }
  
  class PathNotFoundError extends NotFoundError {
    code: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.code = 40401;
      this.message = 'Path not found.';
    }
  }
  
  class InvalidHeaderError extends BadRequestError {
    code: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.code = 40001;
      this.message = 'Invalid headers.';
    }
  }
  
  class InvalidQueryError extends BadRequestError {
    code: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.code = 40002;
      this.message = 'Invalid query.';
    }
  }
  
  class InvalidBodyError extends BadRequestError {
    code: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.code = 40003;
      this.message = 'Invalid body';
    }
  }
  
  class InvalidParamsError extends BadRequestError {
    code: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.code = 40004;
      this.message = 'Invalid params.';
    }
  }
  
  class OperationalError extends InternalServerError {
    code: number;
    message: string;
  
    constructor(detail: string) {
      super(detail);
      this.code = 50001;
      this.message = 'Operational error.';
    }
  }
  
  export {
    AppError,
    BadRequestError,
    UnauthorizedError,
    NotFoundError,
    NotAllowedError,
    InternalServerError,
    ServiceUnavailableError,
    PathNotFoundError,
    InvalidHeaderError,
    InvalidQueryError,
    InvalidBodyError,
    InvalidParamsError,
    OperationalError,
    DuplicateRequestError,
  };