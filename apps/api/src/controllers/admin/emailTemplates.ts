import { Request, Response, NextFunction  } from 'express';
import EmailTemplate from '@models/emailTemplate';
import { createEmailTemplateSchema,updateEmailTemplateSchema } from '@validators/emailTemplateValidator';
import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { fetchAndFormatRecords, pageSortHelper, searchAcrossAllKeys } from "@utils/helper";
import { sortEmailTemplatesCols } from "@constants";
import { getEmployeeById } from '@utils/getEmployeebyId';

class EmailTemplateController {

  public async getEmailTemplates(req: Request, res: Response, next: NextFunction): Promise<void> {

    try {       

      const { keyword } = req.query;
      const { pageNumber, perPage, offset,  sortColumn, sortOrder} = pageSortHelper(req.query, sortEmailTemplatesCols);

      const emailTemplates = await EmailTemplate.query().modify('notDeleted').orderBy(sortColumn, sortOrder);
      
      // Format records with employee details
      let formattedRecords = await fetchAndFormatRecords(emailTemplates);

      // Filter formatted records based on the keyword, if provided
      if (keyword && typeof keyword === 'string') {
        formattedRecords = searchAcrossAllKeys(formattedRecords, keyword);
      }
      // Calculate total items after filtering
      const totalRecords = formattedRecords.length;
      
      // Apply pagination to the filtered records
      const paginatedRecords = formattedRecords.slice(offset, offset + perPage);
       
      res.status(StatusCodes.OK).json(
        getResponse(
          SUCCESS_MESSAGES.EMAILTEMPLATE.RETRIEVED,
          paginatedRecords,
          StatusCodes.OK,
          pageNumber,
          perPage,
          totalRecords,
          keyword,
          sortColumn,
          sortOrder
        )
      );

    } catch (error) {

      next(error);

    }
  }
  
  public async getEmailTemplateById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(isNaN(numericId)){ // if(v.isInteger(id)){  // if(v.isNumber(id)){
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )); 
          return; 
      }
      const emailTemplate = await EmailTemplate.query().modify('notDeleted').findById(numericId);
      if (!emailTemplate) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.EMAILTEMPLATE.RETRIEVED,
            emailTemplate,
            StatusCodes.OK
          ));

      }
    } catch (error) {
      next(error);
    }
  }


  static async checkEmailTemplateIfExists(data:any, excludeId: string = '') {
    if (excludeId != '') {
      var answerOptionType = await EmailTemplate.query()
        .where('TemplateName', data.TemplateName)
        .where('Subject', data.Subject)
        .whereNot('EmailTemplateId', excludeId)
        .modify('notDeleted')
        .first();
    } else {
      var answerOptionType = await EmailTemplate.query().modify('notDeleted').findOne({ TemplateName: data.TemplateName,Subject: data.Subject });
    }
    return !!answerOptionType;
  }


  public async createEmailTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await createEmailTemplateSchema.validate(req.body, { abortEarly: false });
     
      const exists = await EmailTemplateController.checkEmailTemplateIfExists(req.body);

      if (exists) {
        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          ));
          return;
      }else{

        const newEmailTemplate = await EmailTemplate.query().insert(req.body);
  
        res.status(StatusCodes.CREATED).json(
          successResponse(
            SUCCESS_MESSAGES.EMAILTEMPLATE.CREATED,
            newEmailTemplate,
            StatusCodes.CREATED
          ));  
      }        

    } catch (error) {
      next(error);
    }
  }

  public async updateEmailTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await updateEmailTemplateSchema.validate(req.body, { abortEarly: false });

      const { id } = req.params;
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
          return;
      }
      const numericId = Number(id);
      if(isNaN(numericId)){//if(!v.isInteger(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }

      const exists = await EmailTemplateController.checkEmailTemplateIfExists(req.body, id);
      if (exists) {

        res.status(StatusCodes.DUPLICATE).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.DUPLICATE,
            ERROR_MESSAGES.DUPLICATE,
            StatusCodes.DUPLICATE
          ));
          return;
      }


      const updatedEmailTemplate = await EmailTemplate.query().patchAndFetchById(numericId, req.body);
      if (!updatedEmailTemplate) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {

        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.EMAILTEMPLATE.UPDATED,
            updatedEmailTemplate,
            StatusCodes.OK
          ));

      }
    } catch (error) {
      next(error);
    }
  }

  public async deleteEmailTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
  
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          )
        );
        return;
      }
 
  
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }
  
      const updatedEmailTemplate = await EmailTemplate.query().where('EmailTemplateId', numericId).first();
      
      if (!updatedEmailTemplate) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      } else {
        const updatedEmailTemplate = await EmailTemplate.softDelete(numericId,req);
        if (updatedEmailTemplate) {
          res.status(StatusCodes.OK).json(
            successResponse(
              SUCCESS_MESSAGES.EMAILTEMPLATE.DELETED,
              [],
              StatusCodes.OK
            )
          );
        }

      }
    } catch (error) {
      next(error);
    }
  }
  public async updateMailorInAppNotf(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const { id } = req.params;
      if (!id) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.REQUIRED_ID,
            ERROR_MESSAGES.REQUIRED,
            StatusCodes.BAD_REQUEST
          ));
          return;
      }
      const numericId = Number(id);
      if(isNaN(numericId)){//if(!v.isInteger(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }

      const updatedEmailTemplate = await EmailTemplate.query().patchAndFetchById(numericId, req.body);
      if (!updatedEmailTemplate) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.EMAILTEMPLATE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {

        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.EMAILTEMPLATE.UPDATED,
            updatedEmailTemplate,
            StatusCodes.OK
          ));

      }

    } catch (error) {
      next(error);
    }
  }
  




}

export default new EmailTemplateController();