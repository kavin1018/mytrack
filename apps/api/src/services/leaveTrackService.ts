import { Status } from '@root/constants';
import DailyTrack from '@root/models/dailyTrack';
import LeaveTrack from '@root/models/leaveTrack';
import { getLeaveTypeById } from '@root/utils/getLeaveTypeById';
import moment from 'moment';



export async function updateLeaveTrack(
  leave: any,
  res: any,
  submission: any = {}
): Promise<void> {
  try {
    if (!leave.LeaveId) {
      console.log("LeaveId is missing, skipping DailyTrack update");
      return;
    }

    const leaveStart = moment(
      leave.StartDate,
      ["YYYY-MM-DD", "DD/MM/YYYY"],
      true
    ).startOf("day");
    const leaveEnd = moment(
      leave.EndDate,
      ["YYYY-MM-DD", "DD/MM/YYYY"],
      true
    ).endOf("day");

    // Step 1: Get all relevant DailyTrackIds + Date
    const tracks = await DailyTrack.query()
      .where("EmployeeId", leave.EmployeeId)
      .whereBetween("Date", [
        leaveStart.format("YYYY-MM-DD"),
        leaveEnd.format("YYYY-MM-DD"),
      ])
      .where("Status", 1)
      .select("DailyTrackId", "Date");

    const trackIds = tracks.map((t) => t.DailyTrackId);

    if (trackIds.length === 0) {
      console.log(
        `No DailyTrack rows for EmployeeId=${leave.EmployeeId} between ${leave.StartDate} and ${leave.EndDate}`
      );
      return;
    }

    const leaveType = await getLeaveTypeById(leave.LeaveTypeId);

    // Step 2: Fetch existing LeaveTrack rows for this LeaveId
    const existing = await LeaveTrack.query()
      .modify('active')
      .where("LeaveId", leave.LeaveId)
      .select("DailyTrackId");

    const existingIds = existing.map((e) => e.DailyTrackId);

    // Step 3: Find what to insert, update, and delete
    const toInsert = trackIds.filter((id) => !existingIds.includes(id));
    const toDelete = existingIds.filter((id) => !trackIds.includes(id));
    const toUpdate = trackIds.filter((id) => existingIds.includes(id));

    // Step 4: Perform DB changes
    if (toInsert.length > 0) {
      const insertData = tracks
        .filter((t) => toInsert.includes(t.DailyTrackId))
        .map((t) => ({
          LeaveId: leave.LeaveId,          
          LeaveTypeId: leave.LeaveTypeId,
          LeaveTypeName: leaveType.Name,
          ReferenceNo: leave.ReferenceNumber,
          ApprovalStatus: leave.ApprovalStatus,
          DailyTrackId: t.DailyTrackId,
          Date: moment(t.Date).format("YYYY-MM-DD"), // inserting Date from DailyTrack
          EmployeeId: leave.EmployeeId,
          StartCategory: parseInt(leave.StartCategory) || 0,
          EndCategory: parseInt(leave.EndCategory) || 0,
          ...(submission?.SubmissionId && { SubmissionId: submission.SubmissionId }),
        }));

        await LeaveTrack.query().context({ user: res }).insert(insertData);

      if (['Approved', 'Submitted', 'Verified'].includes(leave.ApprovalStatus)) {
        await DailyTrack.query()          
            .context({ user: res })
          .patch({ DayStatusId: 3 })
          .whereIn("DailyTrackId", toInsert);
      } else {
        const existDailyTracks = await DailyTrack.query().modify('active')
          .select("DailyTrackId", "TrackDayStatusId")
          .whereIn("DailyTrackId", toInsert);

        if (existDailyTracks.length > 0) {
          await Promise.all(
            existDailyTracks.map(daily =>
              DailyTrack.query()                
                  .context({ user: res })
                .patch({ DayStatusId: daily.TrackDayStatusId })
                .where("DailyTrackId", daily.DailyTrackId)
            ));

        }
      }
    }
      

    if (toUpdate.length > 0) {
      await LeaveTrack.query()        
        .context({ user: res })
        .patch({
          ApprovalStatus: leave.ApprovalStatus,
          LeaveTypeId: leave.LeaveTypeId,
          LeaveTypeName: leaveType.Name,
          ReferenceNo: leave.ReferenceNumber,
          EmployeeId: leave.EmployeeId,
          StartCategory: parseInt(leave.StartCategory) || 0,
          EndCategory: parseInt(leave.EndCategory) || 0,
          ...(submission?.SubmissionId && { SubmissionId: submission.SubmissionId }),
        })
        .where("LeaveId", leave.LeaveId)
        .whereIn("DailyTrackId", toUpdate);

        if (['Approved', 'Submitted', 'Verified'].includes(leave.ApprovalStatus)) {
          await DailyTrack.query()
            .context({ user: res })
            .patch({ DayStatusId: 3 })
            .whereIn("DailyTrackId", toUpdate);
        } else {
          const existDailyTracks = await DailyTrack.query().modify('active')
            .select("DailyTrackId", "TrackDayStatusId")
            .whereIn("DailyTrackId", toUpdate);

          if (existDailyTracks.length > 0) {
            await Promise.all(existDailyTracks.map(daily =>
              DailyTrack.query()
                .context({ user: res })
                .patch({ DayStatusId: daily.TrackDayStatusId })
                .where("DailyTrackId", daily.DailyTrackId)
            ));

          }
        }
    }

    if (!leave.PreserveOthers && toDelete.length > 0) {
      await LeaveTrack.query()
        .delete()
        .where("LeaveId", leave.LeaveId)
        .whereIn("DailyTrackId", toDelete);

      const existDailyTracks = await DailyTrack.query().findByIds(toDelete); 
      if (existDailyTracks.length > 0) {
            await Promise.all(
              existDailyTracks.map(daily =>
                DailyTrack.query()
                  .context({ user: res })
                  .patch({ DayStatusId: daily.TrackDayStatusId })
                  .where("DailyTrackId", daily.DailyTrackId)
              ));

            
          }
    }

    console.log(
      `Updated ${trackIds.length} DailyTrack rows with LeaveId=${leave.LeaveId} for EmployeeId=${leave.EmployeeId}`
    );
  } catch (error) {
    console.error("Error updating DailyTrack for leave:", error);
  }
}

export async function updateMigrationLeaveTrack(
  leave: any,
  submission: any = {}
): Promise<void> {
  try {
    if (!leave.LeaveId) {
      console.log("LeaveId is missing, skipping DailyTrack update");
      return;
    }

    const leaveStart = moment(
      leave.StartDate,
      ["YYYY-MM-DD", "DD/MM/YYYY"],
      true
    ).startOf("day");
    const leaveEnd = moment(
      leave.EndDate,
      ["YYYY-MM-DD", "DD/MM/YYYY"],
      true
    ).endOf("day");

    // Step 1: Get all relevant DailyTrackIds + Date

    console.log('leave',leave);
    if(leave){

       const tracks = await DailyTrack.query()
      .select("DailyTrackId", "Date")
      .where("EmployeeId", leave.EmployeeId)
      .whereBetween("Date", [
        leaveStart.format("YYYY-MM-DD"),
        leaveEnd.format("YYYY-MM-DD"),
      ])
      .where("Status", 1);

       const trackIds = tracks.map((t) => t.DailyTrackId);

    if (trackIds.length === 0) {
      console.log(
        `No DailyTrack rows for EmployeeId=${leave.EmployeeId} between ${leave.StartDate} and ${leave.EndDate}`
      );
      return;
    }

    const leaveType = await getLeaveTypeById(leave.LeaveTypeId);

    // Step 2: Fetch existing LeaveTrack rows for this LeaveId
    const existing = await LeaveTrack.query()
      .modify('active')
      .where("LeaveId", leave.LeaveId)
      .select("DailyTrackId");

    const existingIds = existing.map((e) => e.DailyTrackId);

    // Step 3: Find what to insert, update, and delete
    const toInsert = trackIds.filter((id) => !existingIds.includes(id));
    const toDelete = existingIds.filter((id) => !trackIds.includes(id));
    const toUpdate = trackIds.filter((id) => existingIds.includes(id));

    // Step 4: Perform DB changes
    if (toInsert.length > 0) {
      const insertData = tracks
        .filter((t) => toInsert.includes(t.DailyTrackId))
        .map((t) => ({
          LeaveId: leave.LeaveId,          
          LeaveTypeId: leave.LeaveTypeId,
          LeaveTypeName: leaveType.Name,
          ReferenceNo: leave.ReferenceNumber,
          ApprovalStatus: leave.ApprovalStatus,
          DailyTrackId: t.DailyTrackId,
          Date: moment(t.Date).format("YYYY-MM-DD"), // inserting Date from DailyTrack
          EmployeeId: leave.EmployeeId,
          StartCategory: parseInt(leave.StartCategory) || 0,
          EndCategory: parseInt(leave.EndCategory) || 0,
          Status : 1,
          ...(submission?.SubmissionId && { SubmissionId: submission.SubmissionId }),
        }));

        await LeaveTrack.query().insert(insertData);

      if (['Approved', 'Submitted', 'Verified'].includes(leave.ApprovalStatus)) {
        await DailyTrack.query()          
            
          .patch({ DayStatusId: 3,TrackDayStatusId: 3 })
          .whereIn("DailyTrackId", toInsert);
      } else {
        const existDailyTracks = await DailyTrack.query().modify('active')
          .select("DailyTrackId", "TrackDayStatusId")
          .whereIn("DailyTrackId", toInsert);

        if (existDailyTracks.length > 0) {
          await Promise.all(
            existDailyTracks.map(daily =>
              DailyTrack.query()                
                  
                .patch({ DayStatusId: daily.TrackDayStatusId })
                .where("DailyTrackId", daily.DailyTrackId)
            ));

        }
      }
    }
      

    if (toUpdate.length > 0) {
      await LeaveTrack.query()        
    
        .patch({
          ApprovalStatus: leave.ApprovalStatus,
          LeaveTypeId: leave.LeaveTypeId,
          LeaveTypeName: leaveType.Name,
          ReferenceNo: leave.ReferenceNumber,
          EmployeeId: leave.EmployeeId,
          StartCategory: parseInt(leave.StartCategory) || 0,
          EndCategory: parseInt(leave.EndCategory) || 0,
          ...(submission?.SubmissionId && { SubmissionId: submission.SubmissionId }),
        })
        .where("LeaveId", leave.LeaveId)
        .whereIn("DailyTrackId", toUpdate);

        if (['Approved', 'Submitted', 'Verified'].includes(leave.ApprovalStatus)) {
          await DailyTrack.query()
            
            .patch({ DayStatusId: 3 })
            .whereIn("DailyTrackId", toUpdate);
        } else {
          const existDailyTracks = await DailyTrack.query().modify('active')
            .select("DailyTrackId", "TrackDayStatusId")
            .whereIn("DailyTrackId", toUpdate);

          if (existDailyTracks.length > 0) {
            await Promise.all(existDailyTracks.map(daily =>
              DailyTrack.query()                
                .patch({ DayStatusId: daily.TrackDayStatusId })
                .where("DailyTrackId", daily.DailyTrackId)
            ));

          }
        }
    }

    if (!leave.PreserveOthers && toDelete.length > 0) {
      await LeaveTrack.query()
        .delete()
        .where("LeaveId", leave.LeaveId)
        .whereIn("DailyTrackId", toDelete);

      const existDailyTracks = await DailyTrack.query().findByIds(toDelete); 
      if (existDailyTracks.length > 0) {
            await Promise.all(
              existDailyTracks.map(daily =>
                DailyTrack.query()                  
                  .patch({ DayStatusId: daily.TrackDayStatusId })
                  .where("DailyTrackId", daily.DailyTrackId)
              ));

            
          }
    }

    console.log(
      `Updated ${trackIds.length} DailyTrack rows with LeaveId=${leave.LeaveId} for EmployeeId=${leave.EmployeeId}`
    );

    }
   

   
  } catch (error) {
    console.error("Error updating DailyTrack for leave:", error);
  }
}

// export async function updateLeaveTrack(
//     leave: any,
//     res: any): Promise<void>
//     {
//         try {
//               if (!leave.LeaveId) {
//                 console.log(' LeaveId is missing, skipping DailyTrack update');
//                 return;
//               }
          
//               const leaveStart = moment(leave.StartDate, ['YYYY-MM-DD', 'DD/MM/YYYY'], true).startOf('day');
//               const leaveEnd = moment(leave.EndDate, ['YYYY-MM-DD', 'DD/MM/YYYY'], true).endOf('day');
          
//               // Step 1: Get all relevant DailyTrackIds for the leave period
//               const trackIds = (
//                 await DailyTrack.query()
//                   .where('EmployeeId', leave.EmployeeId)
//                 //   .whereBetween('Date',[
//                 //     leave.StartDate,
//                 //     leave.EndDate
//                 //   ])
//                   .whereBetween('Date', [
//                     leaveStart.format('YYYY-MM-DD'),
//                     leaveEnd.format('YYYY-MM-DD'),
//                   ])
//                   .where('Status', 1)
//                   .select('DailyTrackId')
//               ).map((t) => t.DailyTrackId);
        
//               console.log('trackIds',trackIds);
//               if (trackIds.length === 0) {
//                 console.log(
//                   `No DailyTrack rows for EmployeeId=${leave.EmployeeId} between ${leave.StartDate} and ${leave.EndDate}`
//                 );        
//                 return;
//               }
        
              

//               const leaveType = await getLeaveTypeById(leave.LeaveTypeId);
//               // Step 2: Fetch existing LeaveTrack rows for this LeaveId
//               const existing = await LeaveTrack.query()
//                 .where('LeaveId', leave.LeaveId)
//                 .select('DailyTrackId');
        
//               const existingIds = existing.map((e) => e.DailyTrackId);
        
//               // Step 3: Find what to insert, update, and delete
//               const toInsert = trackIds.filter((id) => !existingIds.includes(id));
//               const toDelete = existingIds.filter((id) => !trackIds.includes(id));
//               const toUpdate = trackIds.filter((id) => existingIds.includes(id));
        
//               // Step 4: Perform DB changes
//               if (toInsert.length > 0) {
//                 const insertData = toInsert.map((id) => ({
//                   LeaveId: leave.LeaveId,
//                   LeaveTypeId: leave.LeaveTypeId,
//                   LeaveTypeName: leaveType.Name,
//                   ReferenceNo: leave.ReferenceNumber,
//                   ApprovalStatus: leave.ApprovalStatus,
//                   DailyTrackId: id,
//                 }));
//                 await LeaveTrack.query().context({ user: res }).insert(insertData);

                
//               }
        
//               if (toUpdate.length > 0) {
//                 await LeaveTrack.query()
//                   .context({ user: res })
//                   .patch({ 
//                       ApprovalStatus: leave.ApprovalStatus,
//                       LeaveTypeId: leave.LeaveTypeId,
//                       LeaveTypeName: leaveType.Name,
//                       ReferenceNo: leave.ReferenceNumber,
//                    })
//                   .where('LeaveId', leave.LeaveId)
//                   .whereIn('DailyTrackId', toUpdate);

                 
//               }
        
//               if (toDelete.length > 0) {
//                 await LeaveTrack.query()
//                   .delete()
//                   .where('LeaveId', leave.LeaveId)
//                   .whereIn('DailyTrackId', toDelete);

//               }
              
          
//               console.log(`Updated ${trackIds.length} DailyTrack rows with LeaveId=${leave.LeaveId} for EmployeeId=${leave.EmployeeId}`);
//             } catch (error) {
//               console.error('Error updating DailyTrack for leave:', error);
//             }

//     }