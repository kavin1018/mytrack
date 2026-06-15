import { Request, Response, NextFunction } from 'express';
import { errorResponse } from '@utils/responseHandler';
import { ERROR_MESSAGES } from '@root/utils/messages';
import { StatusCodes } from "@utils/statusCodes";

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction): void {
  if ((err.name === 'ValidationError' || err.name === 'RequestError') && err.inner && Array.isArray(err.inner)) {
    const errors = err.inner.map((error:any) => ({
        name: error.path,
        message: error.message,
      }));
      res.status(StatusCodes.INVALID_PARAMS).json(
        errorResponse(
          ERROR_MESSAGES.VALIDATION_ERROR,
          errors,
          StatusCodes.INVALID_PARAMS
        ));
        return;
    // res.status(400).json({ errors });
  } 
  else if (err.statusCode) {
    res.status(err.statusCode).json(
      errorResponse(
        err.message,
        err,
        err.statusCode
      ));
      return;
    // res.status(err.statusCode).json({ error: err.message });
  }else {
    const statusCode = err.status || StatusCodes.INTERNAL_SERVER_ERROR;
    const message = err.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR;

    res.status(statusCode).json(
      errorResponse(
        ERROR_MESSAGES.SERVER_ERROR,
        message,
        statusCode
      ));
      return;
  }

  next(err);
  
//   else {
//     console.error(err);
//     res.status(500).json({ error: 'Internal Server Error' });
//   }
}
