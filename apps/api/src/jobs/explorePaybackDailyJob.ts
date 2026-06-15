import { parentPort } from 'worker_threads';
import fs from 'fs';
import path from 'path';
import moment from 'moment-timezone';
import * as XLSX from 'xlsx';
import DailyTrack from '@root/models/dailyTrack';
import FileInfo from '@root/models/FileInfo';
import { azureStorageService } from '@root/utils/azurestorage';
import PaybackSAPTemplate from '@root/models/PaybackSAPTemplate';
(async () => {
  try {
    const tz = 'Asia/Kuala_Lumpur';
    const runDate = moment.tz(tz).subtract(1,'day'); // export yesterday
    const dateStr = runDate.format('YYYY-MM-DD');
//    const dateStr = moment.tz('2025-01-01',tz).format('YYYY-MM-DD'); // export today
    // Fetch data from DailyTrack for the day
    const records = await DailyTrack.query().modify('active')
      .select(
        'EmployeeId',
        'Name',
        'TAStatus',
        'Date',
        'PaybackStatus'
      )
      .where('PaybackStatus','Paid')
      .where('Date', dateStr);

    // Prepare rows (force PaybackStatus to "Paid" per requirement)
    const rows = records.map((r: any) => ({
      EmployeeId: r.EmployeeId,
      EmployeeName: r.Name,
      PaybackStatus: r.PaybackStatus,
      TAStatus: r.TAStatus,
      Date: moment(r.Date).format('YYYY-MM-DD'),
    }));

    // If nothing to export, exit gracefully
    if (!rows.length) {
      parentPort?.postMessage(`No data found for ${dateStr}`);
      return;
    }

    // Build workbook
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows, {
      header: ['EmployeeId', 'EmployeeName', 'DeductionStatus', 'TAStatus', 'Date'],
    });
    XLSX.utils.book_append_sheet(wb, ws, 'Deduction');

    // Write to temp file
    const fileName = `Payback_${dateStr}.xlsx`;
    const tempDir = path.join(process.cwd(), 'uploads', 'tmp');
    await fs.promises.mkdir(tempDir, { recursive: true });
    const filePath = path.join(tempDir, fileName);
    XLSX.writeFile(wb, filePath);

    // Upload to Azure
    const blobName = `mytravel/paybacks/${fileName}`;
    // const { url } = await azureStorageService.uploadLocalFile(
    //   filePath,
    //   blobName,
    //   'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    // );

    // Insert into FileInfo
        // Insert into FileInfo
        // const fileInfo = await (FileInfo.query() as any)
        // .insert({
        //   AttachementPath: url,
        //   Filename: fileName, // use 'Filename' to match model
        // })
        // .returning('*');

      // Insert into PaybackSAPTemplate
      await (PaybackSAPTemplate.query() as any).insert({
        // TemplateName: fileInfo.Filename,
        // FileInfoId: fileInfo.FileInfoId,
        TemplateStatus: 'Complete',
        IsFinalData: 0,
        CreatedBy: 0,
        ModifiedBy: 0,
      });    // Cleanup local file
    try { await fs.promises.unlink(filePath); } catch {}

    parentPort?.postMessage(`Exported and uploaded ${fileName} for ${dateStr}`);
  } catch (err) {
    parentPort?.postMessage({ error: (err as Error).message });
    throw err;
  }
})();
