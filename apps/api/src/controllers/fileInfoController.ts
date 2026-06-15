import { Request, Response, NextFunction  } from 'express';
import { successResponse, errorResponse, getResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES,ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import FileInfo from '../models/FileInfo';
import { azureStorageService } from '@root/utils/azurestorage';
import DailyTrack from '../models/dailyTrack';


 
class FileInfoController {
 
  public async getFileInfoById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      console.log(numericId)
      if(isNaN(numericId)){ // if(v.isInteger(id)){  // if(v.isNumber(id)){
 
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.FILEINFO.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          ));
          return;
      }
      const fileInfo = await FileInfo.query().modify('notDeleted').findById(numericId);
      if (!fileInfo) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.FILEINFO.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          ));
          return;
      } else {
        const url = new URL(fileInfo.AttachementPath);
        const blobName = url.pathname.split('/').pop(); // Gets the last part of the path
    
        const sasUrl  = await azureStorageService.generateSasToken(blobName);
 
        const resp = {
            ...fileInfo,
            SASUrl: sasUrl
        }
       
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.FILEINFO.RETRIEVED,
            resp,
            StatusCodes.OK
          ));
      }
    } catch (error) {
      next(error);
    }
  }

   public async deleteFileInfoById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.FILEINFO.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }

      const existing = await FileInfo.query().findById(numericId);
      if (!existing) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.FILEINFO.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      }

      // Remove this FileInfoId from any DailyTrack rows that reference it (CSV in FileInfoId)
      const candidateDailyTracks = await DailyTrack.query()
        .select('FileInfoId','DailyTrackId')
        .modify('active')
        .whereNotNull('FileInfoId')
        .where('FileInfoId', 'like', `%${numericId}%`);

      if (candidateDailyTracks && candidateDailyTracks.length > 0) {
        for (const track of candidateDailyTracks as any[]) {
          const parts = String(track.FileInfoId)
            .split(',')
            .map((p: string) => p.trim())
            .filter((p: string) => p.length > 0);

          const filtered = parts.filter((p: string) => Number(p) !== numericId);
          const newValue = filtered.length > 0 ? filtered.join(',') : '';

          // Only patch if there is a change
          if (newValue !== track.FileInfoId) {
            await DailyTrack.query()
              .context({ user: res })
              .patch({ FileInfoId: newValue as any})
              .where('DailyTrackId', track.DailyTrackId);
          }
        }
      }

      await FileInfo.query().deleteById(numericId);

      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.FILEINFO.DELETED,
          { FileInfoId: numericId },
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }
  public async getMultipleFileInfoByIds(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      let { ids } = req.body;
      
      // Handle case where ids is a comma-separated string
      if (typeof ids === 'string') {
        ids = ids.split(',').map(id => id.trim());
      }
      
      // Validate if ids is provided and is an array
      if (!ids || !Array.isArray(ids)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            "IDs must be provided as an array or comma-separated string",
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }
      
      // Convert all IDs to numbers and validate
      const numericIds = ids.map(id => Number(id));
      if (numericIds.some(id => isNaN(id))) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.FILEINFO.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }
      
      // Fetch all file infos in a single query
      const fileInfos = await FileInfo.query()
        .modify('notDeleted')
        .whereIn('FileInfoId', numericIds);
        
      if (!fileInfos || fileInfos.length === 0) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.FILEINFO.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      }
      
      // Generate SAS URLs for all files
      const fileInfosWithSAS = await Promise.all(
        fileInfos.map(async (fileInfo) => {
          const sasUrl = await azureStorageService.generateSasToken(fileInfo.Filename);
          return {
            ...fileInfo,
            SASUrl: sasUrl
          };
        })
      );
      
      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.FILEINFO.RETRIEVED,
          fileInfosWithSAS,
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }
 
}
 
export default new FileInfoController();