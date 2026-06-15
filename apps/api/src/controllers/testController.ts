
import { controllerUtils } from '@mmhe/server';
import { Request, Response, NextFunction  } from 'express';
import { StatusCodes } from "@utils/statusCodes";
import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
const { createController } =
  controllerUtils;





export const getUsers = createController( async (req:Request, res:Response) => {
    const localUser = res.locals.user;


    res.status(StatusCodes.OK).json(
        getResponse(
          SUCCESS_MESSAGES.USERTYPE.RETRIEVED,
          localUser,
          StatusCodes.OK
        )
      );
    return localUser;

  }
);