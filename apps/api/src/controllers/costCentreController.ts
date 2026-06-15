import { Request, Response, NextFunction  } from 'express';
import CostCentre from '@models/costCentres';
import { successResponse,errorResponse,getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { pageSortHelper } from "@utils/helper";
import { sortCostCentresCols } from '@constants';
import Employee from '@root/models/employees';
import CostCentreNew from '@root/models/costCentresNew';

class CostCentreController {

  public async getAllCostCentres(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { keyword, sapdName,costCentreCode } = req.query;


       let costCentreCodes: string[] = [];
      if (typeof costCentreCode === 'string') {
        costCentreCodes = costCentreCode.split(',').map((id) => id.trim());
      } else if (Array.isArray(costCentreCode)) {
        costCentreCodes = costCentreCode as string[];
      }


      let query = CostCentreNew.query()
        .modify(queryBuilder => {
          if (keyword) {
            queryBuilder.where('Description', 'like', `%${keyword}%`);
          }
        });

      if (sapdName) {
        let queryEmployeeCostCentreCodes  = Employee.query()
          .distinct('CostCentreCode')
          .where('SAPDName', sapdName.toString())
          .where('sFTPActive', 1)
          .where('CostCentreCode','!=','')
          .distinct();
          
         
          const employeeCostCentreCodes = await queryEmployeeCostCentreCodes
  
        if (employeeCostCentreCodes.length > 0) {
          const costCentreCodesArray = employeeCostCentreCodes.map(emp => emp.CostCentreCode);
          //limit
          const limitCostCentreCodes = costCentreCodesArray.slice(0, 2000);
          console.log('Filtering CostCentreNew with codes:', limitCostCentreCodes);

            // Filter CostCentreNew by the CostCentreCodes from employees
          query = query.whereIn('OldCostCentreCode', limitCostCentreCodes);
        } 
      }

      if(costCentreCodes.length > 0){
            query = query.whereIn('CostCentreCode',costCentreCodes)
          }
 
       // Apply sorting
  
      // Get total count of items (before pagination)
      const totalItems = await query.resultSize();

  
      const costCentres = await query;
  
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.COSTCENTRE.RETRIEVED,
          costCentres,
          StatusCodes.OK,
          totalItems
        )
      );
    } catch (error) {
      next(error);
    }
  }

  public async getAllCostCentresWithoutPagination(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { keyword } = req.query;

      let query = CostCentreNew.query()
        .modify(queryBuilder => {
          if (keyword) {
            queryBuilder.where('Description', 'like', `%${keyword}%`);
          }
        })
 
  
      const costCentres = await query;
  
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.COSTCENTRE.RETRIEVED,
          costCentres,
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }

  public async getCostCentreById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if(isNaN(numericId)){ // if(v.isInteger(id)){  // if(v.isNumber(id)){

        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.COSTCENTRE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }
      const costCentre = await CostCentre.query().findById(numericId);
      if (!costCentre) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.COSTCENTRE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.COSTCENTRE.RETRIEVED,
            costCentre,
            StatusCodes.OK
          ));
      }
    } catch (error) {
      next(error);
    }
  }
  public async getCostCentresBySAPDCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { sapdCode } = req.params;
      
      // Validate SAPDCode parameter
      if (!sapdCode || sapdCode.trim() === '') {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.COSTCENTRE.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
        return;
      }

      const costCentres = await CostCentre.query()
        .where('SAPDCode', sapdCode.trim());

      if (!costCentres || costCentres.length === 0) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.COSTCENTRE.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
        return;
      }

      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.COSTCENTRE.RETRIEVED,
          costCentres,
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }
  public async getEmployeeWithCostCentre(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { sapdName } = req.query;
      
      let query = Employee.query()
        .select(
          'Employee.CostCentreCode',
          'CostCentre.Description as CostCentre',
          'CostCentre.Description as Department'
        )
        .join('CostCentre', 'Employee.CostCentreCode', 'CostCentre.CostCentreCode')
        .where('Employee.sFTPActive', 1)
        .whereRaw("CAST(Employee.EmployeeId AS VARCHAR) LIKE '2%'")
        .where('Employee.eExecutive', 'E')
        .whereIn('Employee.StaffType', ['1', '2', '3', '6', '7', '8']);

      // Filter by sapdName if provided
      if (sapdName) {
        query = query.where('SAPDName', sapdName.toString());
      }

      // Group by the selected columns
      query = query.groupBy('Employee.CostCentreCode', 'CostCentre.Description');

      const employees = await query;

      res.status(StatusCodes.OK).json({
        status: "success",
        message: "Employee retreived successfully",
        statusCode: 200,
        totalCount: employees.length,
        data: employees
      });
    } catch (error) {
      console.error('Error in getEmployeeWithCostCentre:', error);
      next(error);
    }
  }
}

export default new CostCentreController();