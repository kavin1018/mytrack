import DailyTrack from '@root/models/dailyTrack';
import TravelTrack from '@root/models/travelTrack';
import TravelType from '@root/models/travelType';
import { WorkflowApprover } from '@root/models/workflowApprover';
// import { getTravelTypeById } from '@root/utils/getTravelTypeById';
import moment from 'moment';

export async function updateDailyTrack(employeeId: number, travelId: number | undefined, startDate: string, endDate: string, res: any, travelTypeId?: number,): Promise<void> {
  try {
    if (!startDate || !endDate || !travelId) {
      console.log('StartDate, EndDate, or TravelId is missing, skipping DailyTrack update');
      return;
    }

    // Parse travel dates
    const travelStart = moment(startDate).startOf('day');
    const travelEnd = moment(endDate).endOf('day');

    // Find existing DailyTrack records for this employee that fall within the travel date range
    const existingDailyTracks = await DailyTrack.query().modify('active')
      .select('DailyTrackId')
      .where('EmployeeId', employeeId)
      .where('Date', '>=', travelStart.format('YYYY-MM-DD'))
      .where('Date', '<=', travelEnd.format('YYYY-MM-DD'))
      .where('Status', 1); // Assuming we only want active records

    if (existingDailyTracks.length === 0) {
      console.log(`No existing DailyTrack records found for EmployeeId: ${employeeId} within travel dates: ${startDate} to ${endDate}`);
      return;
    }

    // Update TravelId for all matching DailyTrack records
    const dailyTrackIds = existingDailyTracks.map(track => track.DailyTrackId);

    await DailyTrack.query()
      .context({ user: res })
      .whereIn('DailyTrackId', dailyTrackIds)
      .patch({
        TravelId: travelId,
        TravelTypeId: travelTypeId,
        ModifiedDate: new Date().toISOString()
      });

    console.log(`Updated ${existingDailyTracks.length} DailyTrack records for EmployeeId: ${employeeId}, TravelId: ${travelId}, Travel Dates: ${startDate} to ${endDate}`);
    console.log('Updated DailyTrack IDs:', dailyTrackIds);

  } catch (error) {
    console.error('Error updating DailyTrack:', error);
    // Don't throw error to avoid breaking the main travel creation process
  }
}

export async function syncTravelTrack(opts: {
  EmployeeId: number;
  TravelId: number;
  ReferenceNo: string;
  TravelTypeId: number;
  StartDate: string;
  EndDate: string;
  ApprovalStatus: string; // e.g., 'Submitted' | 'Draft' | 'Approved' | 'Rejected' | 'Cancelled' | 'Verified'
}, res: any): Promise<void> {
  try {
    const { EmployeeId, TravelId, ReferenceNo, TravelTypeId, StartDate, EndDate, ApprovalStatus } = opts;
    if (!TravelId || !StartDate || !EndDate) {
      console.log('TravelTrack sync skipped: missing TravelId/StartDate/EndDate');
      return;
    }

    const formattedStartDate = moment(StartDate, ['YYYY-MM-DD', 'DD/MM/YYYY', moment.ISO_8601]).format('YYYY-MM-DD');
    const formattedEndDate = moment(EndDate, ['YYYY-MM-DD', 'DD/MM/YYYY', moment.ISO_8601]).format('YYYY-MM-DD');

    const workflowApprover = (await WorkflowApprover.query()
      .where('ReferenceNo', ReferenceNo)
      .first()) as any;

    const travelType = (await TravelType.query()
      .where('TravelTypeId', TravelTypeId)
      .first()) as any;

    const trackIds = ((await DailyTrack.query().modify('active')
      .where('EmployeeId', EmployeeId)
      .whereBetween('Date', [formattedStartDate, formattedEndDate])
      .where('Status', 1)
      .select('DailyTrackId')) as any[]).map(t => t.DailyTrackId);




    const WorkflowApproverId = workflowApprover?.WorkflowApproverId || null;

    const travelTypeName = travelType?.Type || '';



    if (trackIds.length === 0) {
      console.log(`No DailyTrack rows for EmployeeId=${EmployeeId} between ${formattedStartDate} and ${formattedEndDate}`);
      return;
    }

    // 2) Existing TravelTrack rows for this TravelId
    const existing = await TravelTrack.query()
      .where('TravelId', TravelId)
      .modify('active')
      .select('DailyTrackId');

    const existingIds = existing.map(e => e.DailyTrackId);

    // 3) Diff
    const toInsert = trackIds.filter(id => !existingIds.includes(id));
    const toDelete = existingIds.filter(id => !trackIds.includes(id));
    const toUpdate = trackIds.filter(id => existingIds.includes(id));

    // 4) Apply changes
    if (toInsert.length > 0) {
      const dailyRows = await DailyTrack.query().modify('active')
        .whereIn('DailyTrackId', toInsert)
        .select('DailyTrackId', 'Date');
      const dateById = new Map(dailyRows.map(d => [d.DailyTrackId, moment(d.Date).format('YYYY-MM-DD')]));
      const insertData: any[] = toInsert.map(id => ({
        TravelId,
        DailyTrackId: id,
        ReferenceNo,
        TravelTypeId,
        TravelTypeName: travelTypeName,
        TravelStartDate: formattedStartDate,
        TravelEndDate: formattedEndDate,
        ApprovalStatus: ApprovalStatus || null,
        Status: 1,
        Date: dateById.get(id) || null,
        EmployeeId,
        SubmissionId: WorkflowApproverId,
      }));

      await TravelTrack.query().context({ user: res }).insert(insertData);

      // Update DayStatusId in DailyTrack table
      if (ApprovalStatus === 'Approved' || ApprovalStatus === 'Submitted' || ApprovalStatus === 'Verified') {
        await DailyTrack.query().context({ user: res })
          .patch({
            DayStatusId: 4,
          }).whereIn("DailyTrackId", toInsert);
      } else {
        // Restore original DayStatusId if not approved/submitted/verified
        const existDailyTracks = await DailyTrack.query()
          .select(
            'DailyTrackId',
            'TrackDayStatusId'
          )
          .findByIds(toInsert);
        if (existDailyTracks.length > 0) {
          for (const daily of existDailyTracks) {
            await DailyTrack.query().context({ user: res })
              .patchAndFetchById(daily.DailyTrackId, {
                DayStatusId: daily.TrackDayStatusId,
              });
          }
        }
      }
    }

    if (toUpdate.length > 0) {
      await TravelTrack.query()
        .context({ user: res, patch: true })
        .patch({
          ApprovalStatus: ApprovalStatus,
          TravelTypeId,
          TravelTypeName: travelTypeName,
          ReferenceNo,
          TravelStartDate: formattedStartDate,
          TravelEndDate: formattedEndDate,
          SubmissionId: WorkflowApproverId, // Also update SubmissionId on updates
        })
        .where('TravelId', TravelId)
        .whereIn('DailyTrackId', toUpdate);

      // Update DayStatusId in DailyTrack table
      if (ApprovalStatus === 'Approved' || ApprovalStatus === 'Submitted' || ApprovalStatus === 'Verified') {
        await DailyTrack.query().context({ user: res })
          .patch({
            DayStatusId: 4,
          }).whereIn("DailyTrackId", toUpdate);
      } else {
        // Restore original DayStatusId if not approved/submitted/verified
        const existDailyTracks = await DailyTrack.query()
          .select(
            'DailyTrackId',
            'TrackDayStatusId'
          )
          .findByIds(toUpdate);
        if (existDailyTracks.length > 0) {
          for (const daily of existDailyTracks) {
            await DailyTrack.query().context({ user: res })
              .patchAndFetchById(daily.DailyTrackId, {
                DayStatusId: daily.TrackDayStatusId,
              });
          }
        }
      }
    }

    if (toDelete.length > 0) {
      await TravelTrack.query()
        .delete()
        .where('TravelId', TravelId)
        .whereIn('DailyTrackId', toDelete);

      // Restore original DayStatusId when deleting
      const existDailyTracks = await DailyTrack.query()
        .select(
          'DailyTrackId',
          'TrackDayStatusId'
        ).findByIds(toDelete);
      if (existDailyTracks.length > 0) {
        for (const daily of existDailyTracks) {
          await DailyTrack.query().context({ user: res })
            .patchAndFetchById(daily.DailyTrackId, {
              DayStatusId: daily.TrackDayStatusId,
            });
        }
      }
    }

    console.log(`TravelTrack synced for TravelId=${TravelId}, DailyTrack rows=${trackIds.length}`);
  } catch (err) {
    console.error('Error syncing TravelTrack:', err);
  }
}


export async function updateTravelTrack(
  travel: any,
  submission: any = {}
): Promise<void> {
  try {
    if (!travel.travelId) {
      console.log("travelId is missing, skipping DailyTrack update");
      return;
    }

    const travelStart = moment(
      travel.StartDate,
      ["YYYY-MM-DD", "DD/MM/YYYY"],
      true
    ).startOf("day");
    const travelEnd = moment(
      travel.EndDate,
      ["YYYY-MM-DD", "DD/MM/YYYY"],
      true
    ).endOf("day");

    // Step 1: Get all relevant DailyTrackIds + Date
    const tracks = await DailyTrack.query().modify('active')
      .where("EmployeeId", travel.EmployeeId)
      .whereBetween("Date", [
        travelStart.format("YYYY-MM-DD"),
        travelEnd.format("YYYY-MM-DD"),
      ])
      .where("Status", 1)
      .select("DailyTrackId", "Date");

    const trackIds = tracks.map((t) => t.DailyTrackId);

    if (trackIds.length === 0) {
      console.log(
        `No DailyTrack rows for EmployeeId=${travel.EmployeeId} between ${travel.StartDate} and ${travel.EndDate}`
      );
      return;
    }

    // const travelType = await gettravelTypeById(travel.TravelTypeId);

    // Step 2: Fetch existing travelTrack rows for this travelId
    const existing = await TravelTrack.query()
      .where("travelId", travel.TravelId)
      .modify('active')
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
          travelId: travel.TravelId,
          travelTypeId: travel.TravelTypeId,
          //   travelTypeName: travelType.Name,
          ReferenceNo: travel.ReferenceNumber,
          ApprovalStatus: travel.ApprovalStatus,
          DailyTrackId: t.DailyTrackId,
          Date: moment(t.Date).format("YYYY-MM-DD"), // inserting Date from DailyTrack
          EmployeeId: travel.EmployeeId,
          StartCategory: travel.StartCategory || 0,
          EndCategory: travel.EndCategory || 0,
          ...(submission?.SubmissionId && { SubmissionId: submission.SubmissionId }),
        }));

      await TravelTrack.query().insert(insertData);

      if (['Approved', 'Submitted', 'Verified'].includes(travel.ApprovalStatus)) {
        await DailyTrack.query()
          .patch({ DayStatusId: 3 })
          .whereIn("DailyTrackId", toInsert);
      } else {
        const existDailyTracks = await DailyTrack.query()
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
      await TravelTrack.query()
        .patch({
          ApprovalStatus: travel.ApprovalStatus,
          travelTypeId: travel.TravelTypeId,
          //   travelTypeName: travelType.Name,
          ReferenceNo: travel.ReferenceNumber,
          EmployeeId: travel.EmployeeId,
          StartCategory: travel.StartCategory,
          EndCategory: travel.EndCategory,
          ...(submission?.SubmissionId && { SubmissionId: submission.SubmissionId }),
        })
        .where("travelId", travel.TravelId)
        .whereIn("DailyTrackId", toUpdate);

      if (['Approved', 'Submitted', 'Verified'].includes(travel.ApprovalStatus)) {
        await DailyTrack.query()

          .patch({ DayStatusId: 3 })
          .whereIn("DailyTrackId", toUpdate);
      } else {
        const existDailyTracks = await DailyTrack.query()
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

    if (toDelete.length > 0) {
      await TravelTrack.query()
        .delete()
        .where("travelId", travel.TravelId)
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
      `Updated ${trackIds.length} DailyTrack rows with travelId=${travel.TravelId} for EmployeeId=${travel.EmployeeId}`
    );
  } catch (error) {
    console.error("Error updating DailyTrack for travel:", error);
  }
}
