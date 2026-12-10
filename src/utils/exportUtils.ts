import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import {
  ClinicDatabase,
  ClinicSettings,
  Medicine,
  Patient,
  Prescription,
  StockTransaction,
} from '../types/clinic';
import {
  formatClinicDate,
  formatExpiryMonth,
  formatIndianMobile,
  getMedicineStatus,
} from './dateUtils';

export type ReportKind = 'patients' | 'prescriptions' | 'stock' | 'transactions';

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareOrDownloadFile(blob: Blob, filename: string, title: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: blob.type });
  if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title,
        files: [file],
      });
      return 'shared';
    } catch {
      triggerBlobDownload(blob, filename);
      return 'downloaded';
    }
  }
  triggerBlobDownload(blob, filename);
  return 'downloaded';
}

export function buildReportRows(
  kind: ReportKind,
  db: ClinicDatabase,
  fromISO: string,
  toISO: string
): Record<string, string | number>[] {
  const df = db.settings.dateFormat;
  const inRange = (iso: string) => {
    const d = iso.slice(0, 10);
    if (fromISO && d < fromISO) return false;
    if (toISO && d > toISO) return false;
    return true;
  };

  if (kind === 'patients') {
    return db.patients
      .filter((p) => inRange(p.lastVisitDate) || inRange(p.firstVisitDate))
      .map((p) => ({
        'Patient ID': p.id,
        'Patient Name': p.name,
        'Age (Yrs)': p.age,
        'Mobile Number': formatIndianMobile(p.mobile),
        'Address': p.address,
        'Aadhaar': p.aadhaar || '—',
        'Diagnosis': p.diagnosis,
        'First Visit': formatClinicDate(p.firstVisitDate, df),
        'Last Visit': formatClinicDate(p.lastVisitDate, df),
        'Total Visits': p.visitCount,
      }));
  }

  if (kind === 'prescriptions') {
    const rows: Record<string, string | number>[] = [];
    db.prescriptions
      .filter((rx) => inRange(rx.date))
      .forEach((rx) => {
        rx.medicines.forEach((m) => {
          rows.push({
            'Rx ID': rx.id,
            'Date': formatClinicDate(rx.date, df),
            'Patient ID': rx.patientId,
            'Patient Name': rx.patientName,
            'Age': rx.patientAge,
            'Mobile': formatIndianMobile(rx.patientMobile),
            'Diagnosis': rx.diagnosis,
            'Medicine': m.medicineName,
            'Potency': m.potency,
            'Qty Given': `${m.quantityGiven} ${m.unitLabel}`,
            'Dosage & Frequency': `${m.dosage} • ${m.frequency}`,
            'Duration': m.duration,
          });
        });
      });
    return rows;
  }

  if (kind === 'stock') {
    return db.medicines.map((m) => {
      const status = getMedicineStatus(m);
      return {
        'Medicine ID': m.id,
        'Medicine Name': m.name,
        'Potency': m.potency,
        'Form': m.form,
        'Available Qty': m.quantity,
        'Unit': m.unitLabel,
        'Unit Price (INR)': m.unitPrice,
        'Expiry': formatExpiryMonth(m.expiryDate),
        'Status': status === 'out' ? 'Out of Stock' : status === 'low' ? 'Low Stock' : 'Available',
      };
    });
  }

  return db.transactions
    .filter((t) => inRange(t.date))
    .map((t) => ({
      'Transaction ID': t.id,
      'Date': formatClinicDate(t.date, df),
      'Medicine': t.medicineName,
      'Potency': t.potency,
      'Type': t.type,
      'Qty Change': t.quantityChange > 0 ? `+${t.quantityChange}` : `${t.quantityChange}`,
      'Balance After': t.balanceAfter,
      'Patient / Note': t.patientName ? `${t.patientName} (${t.patientId}) — ${t.note}` : t.note,
    }));
}

export function generateExcelWorkbookBlob(
  kind: ReportKind,
  db: ClinicDatabase,
  fromISO: string,
  toISO: string
): { blob: Blob; filename: string; rowCount: number } {
  const rows = buildReportRows(kind, db, fromISO, toISO);
  const sheetNames: Record<ReportKind, string> = {
    patients: 'Patient_Details',
    prescriptions: 'Visit_Prescriptions',
    stock: 'Medicine_Stock',
    transactions: 'Stock_Transactions',
  };
  const filePrefixes: Record<ReportKind, string> = {
    patients: 'PragyaClinic_Patient_Details',
    prescriptions: 'PragyaClinic_Visits_Prescriptions',
    stock: 'PragyaClinic_Medicine_Stock',
    transactions: 'PragyaClinic_Stock_Transactions',
  };

  const worksheet = XLSX.utils.json_to_sheet(
    rows.length > 0 ? rows : [{ Notice: 'No matching records found for selected period.' }]
  );

  // Auto-fit column widths reasonably
  if (rows.length > 0) {
    const keys = Object.keys(rows[0]);
    worksheet['!cols'] = keys.map((key) => {
      const maxLen = Math.max(
        key.length,
        ...rows.map((r) => String(r[key] ?? '').length)
      );
      return { wch: Math.min(Math.max(maxLen + 3, 12), 42) };
    });
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetNames[kind]);
  const arrayBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const stamp = new Date().toISOString().slice(0, 10);
  return {
    blob,
    filename: `${filePrefixes[kind]}_${stamp}.xlsx`,
    rowCount: rows.length,
  };
}

export function generatePrescriptionPdfBlob(
  rx: Prescription,
  settings: ClinicSettings,
  patient?: Patient
): { blob: Blob; filename: string } {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  let y = 48;

  // Clinic Header Band
  doc.setFillColor(0, 95, 73);
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(settings.prescriptionHeader || settings.clinicName, margin, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${settings.doctorName}  •  ${settings.clinicMobile}`, margin, 56);
  doc.text(settings.clinicAddress, margin, 72);

  y = 118;

  // Patient & Visit Block
  doc.setFillColor(240, 245, 240);
  doc.setDrawColor(189, 201, 194);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 76, 6, 6, 'FD');

  doc.setTextColor(24, 29, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Patient: ${rx.patientName} (${rx.patientAge} yrs)`, margin + 14, y + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(62, 73, 68);
  doc.text(`ID: ${rx.patientId}   •   Mobile: ${formatIndianMobile(rx.patientMobile)}`, margin + 14, y + 40);
  if (patient?.address) {
    doc.text(`Address: ${patient.address}`, margin + 14, y + 56);
  }

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 95, 73);
  doc.text(`Date: ${formatClinicDate(rx.date, settings.dateFormat)}`, pageWidth - margin - 14, y + 22, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(62, 73, 68);
  doc.text(`Rx No: ${rx.id}`, pageWidth - margin - 14, y + 40, { align: 'right' });

  y += 98;

  // Clinical Assessment
  doc.setTextColor(24, 29, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Diagnosis: ${rx.diagnosis}`, margin, y);
  y += 18;

  if (rx.symptoms) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(62, 73, 68);
    const symLines = doc.splitTextToSize(`Chief Complaints: ${rx.symptoms}`, pageWidth - margin * 2);
    doc.text(symLines, margin, y);
    y += symLines.length * 14 + 12;
  }

  // Rx Heading
  doc.setDrawColor(0, 95, 73);
  doc.setLineWidth(1.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(0, 95, 73);
  doc.text('Rx — Prescribed Homeopathic Remedies', margin, y);
  y += 20;

  // Medicines List
  rx.medicines.forEach((med, idx) => {
    if (y > 720) {
      doc.addPage();
      y = 54;
    }

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(217, 229, 222);
    doc.roundedRect(margin, y, pageWidth - margin * 2, 62, 5, 5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(24, 29, 26);
    doc.text(`${idx + 1}. ${med.medicineName} — ${med.potency}`, margin + 12, y + 20);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(0, 99, 153);
    doc.text(`Qty: ${med.quantityGiven} ${med.unitLabel}`, pageWidth - margin - 12, y + 20, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(24, 29, 26);
    doc.text(`${med.dosage}   •   ${med.frequency}   •   ${med.duration}`, margin + 12, y + 37);

    if (med.instructions) {
      doc.setFontSize(9.5);
      doc.setTextColor(62, 73, 68);
      doc.text(`Instructions: ${med.instructions}`, margin + 12, y + 52);
    }

    y += 72;
  });

  if (rx.notes) {
    y += 6;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(62, 73, 68);
    const noteLines = doc.splitTextToSize(`Doctor's Advice: ${rx.notes}`, pageWidth - margin * 2);
    doc.text(noteLines, margin, y);
  }

  // Footer
  const footerY = doc.internal.pageSize.getHeight() - 60;
  doc.setDrawColor(189, 201, 194);
  doc.setLineWidth(0.75);
  doc.line(margin, footerY - 12, pageWidth - margin, footerY - 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(62, 73, 68);
  doc.text(settings.prescriptionFooter || '', margin, footerY + 4);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.doctorName, pageWidth - margin, footerY + 4, { align: 'right' });

  const blob = doc.output('blob');
  const safeName = rx.patientName.replace(/[^a-z0-9]+/gi, '_');
  return {
    blob,
    filename: `${rx.id}_${safeName}.pdf`,
  };
}

export function generateBackupBlob(payloadJson: string, filename: string): Blob {
  return new Blob([payloadJson], { type: 'application/json' });
}

export function getMedicineTransactionSummary(transactions: StockTransaction[], medicineId: string): StockTransaction[] {
  return transactions
    .filter((t) => t.medicineId === medicineId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getStockStats(medicines: Medicine[]) {
  let available = 0;
  let low = 0;
  let out = 0;
  medicines.forEach((m) => {
    const st = getMedicineStatus(m);
    if (st === 'out') out += 1;
    else if (st === 'low') low += 1;
    else available += 1;
  });
  return { total: medicines.length, available, low, out };
}
