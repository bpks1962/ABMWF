import { Request, Response, NextFunction } from 'express';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import {
  fetchMunicipalityDataset,
  getDistrictById,
  isValidUuid,
} from '../services/abmwfService';
import { formatDateDDMMYYYY, formatINR } from '../utils/format';

const ORG_NAME = 'All Bengal Municipal Workmens Federation (ABMWF)';

const resolveDistrictLabel = async (districtId?: string): Promise<string> => {
  if (!districtId || districtId === 'all' || !isValidUuid(districtId)) {
    return 'All Districts';
  }
  try {
    const d = await getDistrictById(districtId);
    return d.districtName;
  } catch {
    return 'Selected District';
  }
};

export const exportExcel = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      districtId,
      year,
      type,
      search,
      sortBy = 'municipalityName',
      sortOrder = 'asc',
      report = 'summary',
    } = req.query as any;

    const isCommitteeReport = report === 'committee';

    const [{ rows, totals, year: resolvedYear }, districtLabel] = await Promise.all([
      fetchMunicipalityDataset({
        districtId,
        year: year ? Number(year) : undefined,
        type,
        search,
        sortBy,
        sortOrder,
        includeCommittees: isCommitteeReport,
      }),
      resolveDistrictLabel(districtId),
    ]);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = ORG_NAME;
    workbook.created = new Date();

    const sheet = workbook.addWorksheet(
      isCommitteeReport ? 'Committee Contacts' : 'Municipality Report'
    );

    const totalColumns = isCommitteeReport ? 13 : 11;

    // Title rows
    sheet.mergeCells(1, 1, 1, totalColumns);
    const titleCell = sheet.getCell(1, 1);
    titleCell.value = ORG_NAME;
    titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC92812' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(1).height = 28;

    sheet.mergeCells(2, 1, 2, totalColumns);
    const subCell = sheet.getCell(2, 1);
    subCell.value = `${isCommitteeReport ? 'Committee Contact Report' : 'Municipality & Membership Report'} | District: ${districtLabel} | Membership Year: ${resolvedYear} | Generated: ${formatDateDDMMYYYY(new Date().toISOString())}`;
    subCell.font = { bold: true, size: 10, color: { argb: 'FF171717' } };
    subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFBE9E6' } };
    subCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(2).height = 20;

    sheet.addRow([]);

    if (isCommitteeReport) {
      const headers = [
        'Sl. No.',
        'District Name',
        'Municipality Name',
        'Unit Secretary Name',
        'Unit Secretary Phone',
        'Unit President Name',
        'Unit President Phone',
        'District Secretary Name',
        'District Secretary Phone',
        'District President Name',
        'District President Phone',
        'District Cashier Name',
        'District Cashier Phone',
      ];
      const headerRow = sheet.addRow(headers);
      headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FF171717' }, size: 10 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE3E3E3' } },
          bottom: { style: 'medium', color: { argb: 'FFC92812' } },
          left: { style: 'thin', color: { argb: 'FFE3E3E3' } },
          right: { style: 'thin', color: { argb: 'FFE3E3E3' } },
        };
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      });
      headerRow.height = 24;

      rows.forEach((r, idx) => {
        const dataRow = sheet.addRow([
          idx + 1,
          r.districtName,
          r.municipalityName,
          r.unitCommittee?.secretaryName || '-',
          r.unitCommittee?.secretaryPhone || '-',
          r.unitCommittee?.presidentName || '-',
          r.unitCommittee?.presidentPhone || '-',
          r.districtCommittee?.secretaryName || '-',
          r.districtCommittee?.secretaryPhone || '-',
          r.districtCommittee?.presidentName || '-',
          r.districtCommittee?.presidentPhone || '-',
          r.districtCommittee?.cashierName || '-',
          r.districtCommittee?.cashierPhone || '-',
        ]);
        dataRow.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE3E3E3' } },
            bottom: { style: 'thin', color: { argb: 'FFE3E3E3' } },
            left: { style: 'thin', color: { argb: 'FFE3E3E3' } },
            right: { style: 'thin', color: { argb: 'FFE3E3E3' } },
          };
          cell.alignment = { vertical: 'middle' };
        });
      });

      sheet.columns = [
        { width: 8 },
        { width: 20 },
        { width: 24 },
        { width: 22 },
        { width: 17 },
        { width: 22 },
        { width: 17 },
        { width: 22 },
        { width: 17 },
        { width: 22 },
        { width: 17 },
        { width: 22 },
        { width: 17 },
      ];
    } else {
      const headers = [
        'Sl. No.',
        'District Name',
        'Municipality Name',
        'Municipality Type',
        'Total Members',
        'Total Amount (INR)',
        'Unit Conference Date',
        'District Conference Date',
        'Receipt No.',
        'Receipt Date',
        'Remark',
      ];
      const headerRow = sheet.addRow(headers);
      headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FF171717' }, size: 10 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE3E3E3' } },
          bottom: { style: 'medium', color: { argb: 'FFC92812' } },
          left: { style: 'thin', color: { argb: 'FFE3E3E3' } },
          right: { style: 'thin', color: { argb: 'FFE3E3E3' } },
        };
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      });
      headerRow.height = 24;

      rows.forEach((r, idx) => {
        const dataRow = sheet.addRow([
          idx + 1,
          r.districtName,
          r.municipalityName,
          r.municipalityType,
          r.totalMembers,
          r.totalAmount,
          formatDateDDMMYYYY(r.unitConferenceDate),
          formatDateDDMMYYYY(r.districtConferenceDate),
          r.receiptNo || '-',
          formatDateDDMMYYYY(r.receiptDate),
          r.remark || '-',
        ]);
        // Preserve leading zeros on Receipt No.
        dataRow.getCell(9).numFmt = '@';
        dataRow.getCell(6).numFmt = '₹#,##0.00';
        dataRow.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
        dataRow.getCell(6).alignment = { horizontal: 'right', vertical: 'middle' };
        dataRow.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE3E3E3' } },
            bottom: { style: 'thin', color: { argb: 'FFE3E3E3' } },
            left: { style: 'thin', color: { argb: 'FFE3E3E3' } },
            right: { style: 'thin', color: { argb: 'FFE3E3E3' } },
          };
        });
      });

      // Totals row across ALL matching records
      const totalRow = sheet.addRow([
        '',
        '',
        '',
        'TOTAL',
        totals.totalMembers,
        totals.totalAmount,
        '',
        '',
        '',
        '',
        '',
      ]);
      totalRow.font = { bold: true, size: 10 };
      totalRow.getCell(6).numFmt = '₹#,##0.00';
      totalRow.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
      totalRow.getCell(6).alignment = { horizontal: 'right', vertical: 'middle' };
      totalRow.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFBE9E6' } };
        cell.border = {
          top: { style: 'medium', color: { argb: 'FFC92812' } },
          bottom: { style: 'medium', color: { argb: 'FFC92812' } },
          left: { style: 'thin', color: { argb: 'FFE3E3E3' } },
          right: { style: 'thin', color: { argb: 'FFE3E3E3' } },
        };
      });

      sheet.columns = [
        { width: 8 },
        { width: 20 },
        { width: 24 },
        { width: 22 },
        { width: 15 },
        { width: 19 },
        { width: 18 },
        { width: 19 },
        { width: 15 },
        { width: 15 },
        { width: 28 },
      ];
    }

    const safeFilePrefix = isCommitteeReport ? 'ABMWF_Committee_Contacts' : 'ABMWF_Municipalities';
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFilePrefix}_${resolvedYear}.xlsx"`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
};

export const exportPdf = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      districtId,
      year,
      type,
      search,
      sortBy = 'municipalityName',
      sortOrder = 'asc',
      report = 'summary',
    } = req.query as any;

    const isCommitteeReport = report === 'committee';

    const [{ rows, totals, year: resolvedYear }, districtLabel] = await Promise.all([
      fetchMunicipalityDataset({
        districtId,
        year: year ? Number(year) : undefined,
        type,
        search,
        sortBy,
        sortOrder,
        includeCommittees: isCommitteeReport,
      }),
      resolveDistrictLabel(districtId),
    ]);

    const safeFilePrefix = isCommitteeReport ? 'ABMWF_Committee_Contacts' : 'ABMWF_Municipalities';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFilePrefix}_${resolvedYear}.pdf"`
    );

    const doc = new PDFDocument({
      layout: 'landscape',
      size: 'A4',
      margin: 28,
      bufferPages: true,
    });

    doc.pipe(res);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const startX = doc.page.margins.left;

    const drawHeader = () => {
      doc
        .fillColor('#C92812')
        .font('Helvetica-Bold')
        .fontSize(14)
        .text(ORG_NAME, startX, 24, { width: pageWidth, align: 'center' });
      doc
        .fillColor('#555555')
        .font('Helvetica')
        .fontSize(9)
        .text(
          `${isCommitteeReport ? 'Committee Contact Report' : 'Municipality & Membership Report'}  |  District: ${districtLabel}  |  Year: ${resolvedYear}  |  Generated: ${formatDateDDMMYYYY(new Date().toISOString())}`,
          startX,
          42,
          { width: pageWidth, align: 'center' }
        );
      doc
        .strokeColor('#C92812')
        .lineWidth(1.5)
        .moveTo(startX, 56)
        .lineTo(startX + pageWidth, 56)
        .stroke();
    };

    const columns = isCommitteeReport
      ? [
          { header: 'Sl', width: 24 },
          { header: 'District', width: 72 },
          { header: 'Municipality', width: 82 },
          { header: 'Unit Sec.', width: 80 },
          { header: 'Unit Sec. Ph', width: 72 },
          { header: 'Unit Pres.', width: 80 },
          { header: 'Unit Pres. Ph', width: 72 },
          { header: 'Dist. Sec.', width: 78 },
          { header: 'Dist. Pres.', width: 78 },
          { header: 'Dist. Cashier', width: 78 },
          { header: 'Cashier Ph', width: 70 },
        ]
      : [
          { header: 'Sl', width: 26 },
          { header: 'District', width: 82 },
          { header: 'Municipality', width: 96 },
          { header: 'Type', width: 78 },
          { header: 'Members', width: 52, align: 'right' as const },
          { header: 'Amount (INR)', width: 78, align: 'right' as const },
          { header: 'Unit Conf.', width: 64 },
          { header: 'Dist. Conf.', width: 64 },
          { header: 'Receipt No', width: 64 },
          { header: 'Receipt Date', width: 64 },
          { header: 'Remark', width: 118 },
        ];

    const drawTableHeader = (y: number) => {
      doc.rect(startX, y, pageWidth, 18).fill('#F5F5F5');
      doc.strokeColor('#C92812').lineWidth(0.75).moveTo(startX, y + 18).lineTo(startX + pageWidth, y + 18).stroke();
      let x = startX;
      doc.fillColor('#171717').font('Helvetica-Bold').fontSize(7);
      for (const col of columns) {
        doc.text(col.header, x + 3, y + 5, {
          width: col.width - 6,
          align: (col as any).align || 'left',
          ellipsis: true,
        });
        x += col.width;
      }
      return y + 18;
    };

    drawHeader();
    let y = drawTableHeader(64);
    const rowHeight = 16;
    const maxY = doc.page.height - doc.page.margins.bottom - 20;

    rows.forEach((r, idx) => {
      if (y + rowHeight > maxY) {
        doc.addPage({ layout: 'landscape', size: 'A4', margin: 28 });
        drawHeader();
        y = drawTableHeader(64);
      }

      if (idx % 2 === 1) {
        doc.rect(startX, y, pageWidth, rowHeight).fill('#FAF9F7');
      }

      const cells = isCommitteeReport
        ? [
            String(idx + 1),
            r.districtName,
            r.municipalityName,
            r.unitCommittee?.secretaryName || '-',
            r.unitCommittee?.secretaryPhone || '-',
            r.unitCommittee?.presidentName || '-',
            r.unitCommittee?.presidentPhone || '-',
            r.districtCommittee?.secretaryName || '-',
            r.districtCommittee?.presidentName || '-',
            r.districtCommittee?.cashierName || '-',
            r.districtCommittee?.cashierPhone || '-',
          ]
        : [
            String(idx + 1),
            r.districtName,
            r.municipalityName,
            r.municipalityType,
            String(r.totalMembers),
            formatINR(r.totalAmount).replace('₹', 'Rs. '),
            formatDateDDMMYYYY(r.unitConferenceDate),
            formatDateDDMMYYYY(r.districtConferenceDate),
            r.receiptNo || '-',
            formatDateDDMMYYYY(r.receiptDate),
            r.remark || '-',
          ];

      let x = startX;
      doc.fillColor('#171717').font('Helvetica').fontSize(6.5);
      columns.forEach((col, ci) => {
        doc.text(cells[ci], x + 3, y + 4, {
          width: col.width - 6,
          align: (col as any).align || 'left',
          lineBreak: false,
          ellipsis: true,
        });
        x += col.width;
      });

      doc
        .strokeColor('#E3E3E3')
        .lineWidth(0.4)
        .moveTo(startX, y + rowHeight)
        .lineTo(startX + pageWidth, y + rowHeight)
        .stroke();

      y += rowHeight;
    });

    if (!isCommitteeReport) {
      if (y + 20 > maxY) {
        doc.addPage({ layout: 'landscape', size: 'A4', margin: 28 });
        drawHeader();
        y = 68;
      }
      doc.rect(startX, y, pageWidth, 20).fill('#FBE9E6');
      let x = startX;
      doc.fillColor('#171717').font('Helvetica-Bold').fontSize(7.5);
      const totalCells = [
        '',
        '',
        '',
        'TOTAL',
        String(totals.totalMembers),
        formatINR(totals.totalAmount).replace('₹', 'Rs. '),
        '',
        '',
        '',
        '',
        '',
      ];
      columns.forEach((col, ci) => {
        if (totalCells[ci]) {
          doc.text(totalCells[ci], x + 3, y + 6, {
            width: col.width - 6,
            align: (col as any).align || 'left',
            lineBreak: false,
          });
        }
        x += col.width;
      });
    }

    doc.end();
  } catch (err) {
    next(err);
  }
};
