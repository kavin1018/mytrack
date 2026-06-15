import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface Item {
    EmployeeId: string;
    Name: string;
    Group: string;
    Date: string;
    Day: string;
    TrackTimeIn?: string;
    TimeIn?: string;
    TrackTimeOut?: string;
    TimeOut?: string;
    TrackedWorkingHours?: string;
    TotalHour?: string;
    OStatus?: string;
    Status?: string;
    Reason?: string;
    UpdatedTimeIn?: string;
    UpdatedTimeOut?: string;
    CostCenter?: string;
    [key: string]: any;
}

const formatDate = (dateString: string | number | Date): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
};

const calculateTotalHours = (timeIn: string, timeOut: string): string => {
    if (!timeIn || !timeOut) return '0.00';
    const [inHour = '0', inMinute = '0'] = timeIn.split(':');
    const [outHour = '0', outMinute = '0'] = timeOut.split(':');
    const inDate = new Date(0, 0, 0, Number(inHour), Number(inMinute));
    const outDate = new Date(0, 0, 0, Number(outHour), Number(outMinute));
    let diff = (outDate.getTime() - inDate.getTime()) / 1000 / 60 / 60;
    if (diff < 0) diff += 24;
    if (!Number.isFinite(diff)) return '0.00';
    return diff.toFixed(2);
};

export const generateTimeAndAttendancePDF = (items: any) => {
    try {
        if (items.length === 0) {
            throw new Error('No data to export');
        }

        // Group items by employee
        const groupedByEmployee = items.reduce((acc: any, item: any) => {
            const key = `${item.EmployeeId}_${item.Name}`;
            if (!acc[key]) {
                acc[key] = {
                    EmployeeId: item.EmployeeId,
                    Name: item.Name,
                    CostCenter: item.CostCenter || '',
                    Group: item.Group || '',
                    items: [],
                };
            }
            acc[key].items.push(item);
            return acc;
        }, {});

        const employeeCount = Object.keys(groupedByEmployee).length;
        const isSingleEmployee = employeeCount === 1;

        // Create PDF
        const pdf = new jsPDF('l', 'mm', 'a4'); // Landscape A4
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const margin = 10;

        // Prepare all items for table
        const allItems: any[] = [];
        Object.values(groupedByEmployee).forEach((employeeData: any) => {
            employeeData.items.forEach((item: any) => {
                allItems.push({
                    ...item,
                    _employeeId: employeeData.EmployeeId,
                    _employeeName: employeeData.Name,
                    _group: employeeData.Group,
                    _costCenter: employeeData.CostCenter,
                });
            });
        });

        // Sort items
        if (isSingleEmployee) {
            allItems.sort((a, b) => {
                const dateA = new Date(a.Date);
                const dateB = new Date(b.Date);
                return dateA.getTime() - dateB.getTime();
            });
        } else {
            allItems.sort((a, b) => {
                const nameCompare = (a._employeeName || '').localeCompare(b._employeeName || '');
                if (nameCompare !== 0) return nameCompare;
                const dateA = new Date(a.Date);
                const dateB = new Date(b.Date);
                return dateA.getTime() - dateB.getTime();
            });
        }

        let yPosition = margin;

        // Header
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.text('STRICTLY CONFIDENTIAL', pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 7;

        pdf.setFontSize(14);
        pdf.text('MALAYSIA MARINE AND HEAVY ENGINEERING SDN BHD', pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 8;

        pdf.setFontSize(12);
        pdf.text('TIME & ATTENDANCE REPORT', pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 10;

        // Employee details (if single employee)
        if (isSingleEmployee) {
            const employeeData = Object.values(groupedByEmployee)[0] as any;
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'bold');
            pdf.text(`Staff: ${employeeData.EmployeeId} - ${employeeData.Name}`, margin, yPosition);
            yPosition += 6;

            pdf.setFont('helvetica', 'normal');
            pdf.text(`Cost Centre: ${employeeData.CostCenter || '-'}`, margin, yPosition);
            yPosition += 6;

            pdf.text(`Group: ${employeeData.Group || '-'}`, margin, yPosition);
            yPosition += 8;
        } else {
            yPosition += 3;
        }

        // Prepare table data
        const tableData = allItems.map((row) => {
            const timeIn = row.TrackTimeIn || row.TimeIn || '00:00';
            const timeOut = row.TrackTimeOut || row.TimeOut || '00:00';
            const totalHours = row.TrackedWorkingHours || row.TotalHour || calculateTotalHours(timeIn, timeOut);

            return [
                row._employeeId || row.EmployeeId || '',
                row._employeeName || row.Name || '',
                row._group || row.Group || '',
                formatDate(row.Date),
                row.Day || '',
                timeIn,
                timeOut,
                totalHours,
                row.OStatus || '',
                row.Reason || '',
                row.UpdatedTimeIn || '',
                row.UpdatedTimeOut || '',
            ];
        });

        // Define columns
        const columns = [
            { header: 'Employee ID', dataKey: 'col1' },
            { header: 'Employee Name', dataKey: 'col2' },
            { header: 'T&A Date', dataKey: 'col4' },
            { header: 'Day', dataKey: 'col5' },
            { header: 'Time In', dataKey: 'col6' },
            { header: 'Time Out', dataKey: 'col7' },
            { header: 'Total Hours', dataKey: 'col8' },
            { header: 'Day Status', dataKey: 'col9' },
            { header: 'Reason', dataKey: 'col10' },
            { header: 'Updated Time In', dataKey: 'col11' },
            { header: 'Updated Time Out', dataKey: 'col12' },
        ];

        // Convert table data to object format for autoTable
        const tableRows = tableData.map((row) => ({
            col1: row[0],
            col2: row[1],
            col4: row[3],
            col5: row[4],
            col6: row[5],
            col7: row[6],
            col8: row[7],
            col9: row[8],
            col10: row[9],
            col11: row[10],
            col12: row[11],
        }));

        // Generate table using autoTable
        autoTable(pdf, {
            startY: yPosition,
            head: [columns.map((col) => col.header)],
            body: tableRows.map((row) => [
                row.col1,
                row.col2,
                row.col4,
                row.col5,
                row.col6,
                row.col7,
                row.col8,
                row.col9,
                row.col10,
                row.col11,
                row.col12,
            ]),
            theme: 'grid',
            headStyles: {
                fillColor: [232, 232, 232],
                textColor: [0, 0, 0],
                fontStyle: 'bold',
                fontSize: 8,
                halign: 'center',
                valign: 'middle',
            },
            bodyStyles: {
                fontSize: 7,
                cellPadding: 2,
                valign: 'middle',
            },
            columnStyles: {
                col1: { cellWidth: 22, halign: 'left' }, // Employee ID
                col2: { cellWidth: 38, halign: 'left' }, // Employee Name
                col3: { cellWidth: 18, halign: 'center' }, // Group
                col4: { cellWidth: 22, halign: 'center' }, // T&A Date
                col5: { cellWidth: 18, halign: 'center' }, // Day
                col6: { cellWidth: 20, halign: 'center' }, // Time In
                col7: { cellWidth: 20, halign: 'center' }, // Time Out
                col8: { cellWidth: 20, halign: 'center' }, // Total Hours
                col9: { cellWidth: 22, halign: 'left' }, // Day Status
                col10: { cellWidth: 22, halign: 'left' }, // Reason
                col11: { cellWidth: 20, halign: 'center' }, // Updated Time In
                col12: { cellWidth: 20, halign: 'center' }, // Updated Time Out
            },
            margin: { left: margin, right: margin },
            didDrawPage: (data) => {
                // Footer on each page
                const footerY = pageHeight - 8;
                pdf.setFontSize(9);
                pdf.setFont('helvetica', 'bold');
                pdf.text('STRICTLY CONFIDENTIAL', pageWidth / 2, footerY, { align: 'center' });
            },
        });

        // Open PDF in new tab
        const pdfBlob = pdf.output('blob');
        const pdfUrl = URL.createObjectURL(pdfBlob);
        window.open(pdfUrl, '_blank');

        setTimeout(() => {
            URL.revokeObjectURL(pdfUrl);
        }, 100);

        return { success: true, message: 'PDF generated successfully' };
    } catch (error) {
        console.error('Error generating PDF:', error);
        return { success: false, message: 'Failed to generate PDF' };
    }
};
