const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');

// ---------- Helpers ----------
function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  });
}

function formatCurrency(amount, useUnicodeFont) {
  const num = parseFloat(amount) || 0;
  const symbol = useUnicodeFont ? '₹' : 'Rs.';
  return symbol + num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function shortHash(hash) {
  if (!hash || hash.length < 12) return hash || 'N/A';
  return hash.slice(0, 8) + '…' + hash.slice(-4);
}

function getStatusColor(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('partial')) return '#f59e0b';
  if (s.includes('pending')) return '#dc2626';
  return '#16a34a'; // green for paid
}

// ---------- Main Generator ----------
const generateReceiptPDF = (receipt, user, qrCodeDataUrl) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 30, bottom: 30, left: 30, right: 30 }
      });

      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // ---------- 1. Border ----------
      doc.save()
        .lineWidth(1)
        .strokeColor('#d9e3ee')
        .roundedRect(18, 18, doc.page.width - 36, doc.page.height - 36, 10)
        .stroke()
        .restore();

      // ---------- 2. Font setup ----------
      const fontPath = path.join(__dirname, '../fonts');
      const regularFont = path.join(fontPath, 'NotoSans-Regular.ttf');
      const boldFont = path.join(fontPath, 'NotoSans-Bold.ttf');

      let fontRegular = 'Helvetica';
      let fontBold = 'Helvetica-Bold';
      let useUnicodeFont = false;

      if (fs.existsSync(regularFont) && fs.existsSync(boldFont)) {
        try {
          doc.registerFont('NotoSans', regularFont);
          doc.registerFont('NotoSans-Bold', boldFont);
          fontRegular = 'NotoSans';
          fontBold = 'NotoSans-Bold';
          useUnicodeFont = true;
        } catch (_) { /* fallback */ }
      }

      const margin = 30;
      const pageWidth = doc.page.width;
      const contentWidth = pageWidth - 2 * margin;
      let y = margin;

      function ensureSpace(needed) {
        if (y + needed > doc.page.height - margin) {
          doc.addPage();
          y = margin;
        }
      }

      // ---------- 3. Watermark with Cross (X) ----------
     doc.save();
doc.translate(pageWidth / 2, doc.page.height / 2);

doc.fillColor('#c7d3df')
   .opacity(0.05)
   .font(fontBold)
   .fontSize(120);

// First
doc.save();
doc.rotate(-45);
doc.text('PAID', -220, -60, { width: 440, align: 'center' });
doc.restore();

// Second
doc.save();
doc.rotate(45);
doc.text('PAID', -220, -60, { width: 440, align: 'center' });
doc.restore();

doc.restore();

      // ---------- 4. Header ----------
      const pgName = user.pgName || 'PG Receipt';
      const address = user.pgAddress || '';
      const contact = user.pgContact ? `Phone: ${user.pgContact}` : '';
      const gstin = user.gstin ? `GSTIN: ${user.gstin}` : '';

      doc.font(fontBold).fontSize(22);
      const nameH = doc.heightOfString(pgName, { width: contentWidth - 140 });

      doc.font(fontRegular).fontSize(10);
      const addressH = doc.heightOfString(address, { width: contentWidth - 140, lineGap: 2 });
      const contactH = contact ? doc.heightOfString(contact, { width: contentWidth - 140 }) : 0;

      const headerH = Math.max(80, nameH + addressH + contactH + 45);

      ensureSpace(headerH + 14);
      const headerY = y;

      doc.save()
        .fillColor('#1f3a4b')
        .roundedRect(margin, headerY, contentWidth, headerH, 8)
        .fill()
        .restore();

      doc.fillColor('#ffffff')
         .font(fontBold).fontSize(22)
         .text(pgName, margin + 14, headerY + 10, { width: contentWidth - 140 });

      doc.font(fontRegular).fontSize(10)
         .text(address, margin + 14, headerY + 40, { width: contentWidth - 140, lineGap: 2 });

      if (contact) {
        const phoneY = doc.y + 4;
        doc.text(contact, margin + 14, phoneY, { width: contentWidth - 140 });
      }

      if (gstin) {
        doc.save();
        doc.fillColor('#FFFFFF');
        doc.opacity(0.7);
        doc.font(fontRegular).fontSize(8)
           .text(gstin, margin + contentWidth - 140, headerY + 10, {
             align: 'right',
             width: 130
           });
        doc.opacity(1);
        doc.restore();
      }

      y = headerY + headerH + 14;

      // ---------- 5. Title ----------
      ensureSpace(25);
      doc.font(fontBold).fontSize(18).fillColor('#1f3a4b')
         .text('PAYMENT RECEIPT', margin, y, { align: 'center', width: contentWidth });
      y = doc.y + 14;

      // ---------- 6. Receipt No & Date ----------
      ensureSpace(18);
      doc.font(fontRegular).fontSize(9).fillColor('#4d6272')
         .text(`Receipt No: ${receipt.receiptNumber || 'N/A'}`, margin, y, { align: 'right', width: contentWidth })
         .text(`Date: ${formatDate(receipt.createdAt)}`, margin, doc.y + 2, { align: 'right', width: contentWidth });
      y = doc.y + 10;

      // ---------- 7. Tenant & Payment Details ----------
      const colGap = 12;
      const colWidth = (contentWidth - colGap) / 2;
      const boxPad = 12;

      const leftLines = [
        `Name: ${receipt.receivedFrom || receipt.tenantName || ''}`,
        `Phone: ${receipt.tenantPhone || ''}`,
        `Room: ${receipt.roomNumber || ''}`,
        `Bed: ${receipt.bedNumber || ''}`,
        ...(receipt.tenantJoiningDate ? [`Joined: ${formatDate(receipt.tenantJoiningDate)}`] : []),
        `Aadhaar: ${receipt.aadhaarLast4 ? 'XXXX-XXXX-' + receipt.aadhaarLast4 : ''}`
      ].filter(line => !line.endsWith(': '));

      // Build payment lines WITHOUT status – we'll add status separately
      const rightLines = [
        `For Month: ${receipt.forMonth || ''}`,
        `Payment Type: ${receipt.paymentType === 'initial' ? 'NEW JOINER / INITIAL' : receipt.paymentType === 'monthly' ? 'MONTHLY' : 'UNCLASSIFIED LEGACY'}`,
        `Payment Mode: ${(receipt.paymentMode || 'cash').replace('_', ' ').toUpperCase()}`,
        `Transaction ID: ${receipt.transactionId || 'N/A'}`,
        `Received By: ${receipt.receivedBy || user.pgName || 'Admin'}`
      ];

      // Calculate height for left and right (without status)
      const leftH = doc.heightOfString(leftLines.join('\n'), { width: colWidth - 2*boxPad, font: fontRegular, fontSize: 9, lineGap: 2 });
      const rightHWithoutStatus = doc.heightOfString(rightLines.join('\n'), { width: colWidth - 2*boxPad, font: fontRegular, fontSize: 9, lineGap: 2 });

      // Add extra height for status line (about 16px)
      const statusExtra = 16;
      const boxHeight = Math.max(70, Math.max(leftH, rightHWithoutStatus) + 28 + statusExtra);

      ensureSpace(boxHeight + 12);
      const boxY = y;

      // Left box
      doc.save()
        .fillColor('#f8faff')
        .roundedRect(margin, boxY, colWidth, boxHeight, 6)
        .fill()
        .strokeColor('#d0dceb')
        .lineWidth(0.5)
        .roundedRect(margin, boxY, colWidth, boxHeight, 6)
        .stroke()
        .restore();
      doc.fillColor('#1f3a4b').font(fontBold).fontSize(11)
         .text('TENANT DETAILS', margin + boxPad, boxY + 6);
      doc.font(fontRegular).fontSize(9).fillColor('#3d4f5f')
         .text(leftLines.join('\n'), margin + boxPad, boxY + 24, { width: colWidth - 2*boxPad, lineGap: 2 });

      // Right box
      const col2X = margin + colWidth + colGap;
      doc.save()
        .fillColor('#f8faff')
        .roundedRect(col2X, boxY, colWidth, boxHeight, 6)
        .fill()
        .strokeColor('#d0dceb')
        .lineWidth(0.5)
        .roundedRect(col2X, boxY, colWidth, boxHeight, 6)
        .stroke()
        .restore();

      doc.fillColor('#1f3a4b').font(fontBold).fontSize(11)
         .text('PAYMENT DETAILS', col2X + boxPad, boxY + 6);

      // Draw right lines without status
      const rightTextStartY = boxY + 24;
      doc.font(fontRegular).fontSize(9).fillColor('#3d4f5f')
         .text(rightLines.join('\n'), col2X + boxPad, rightTextStartY, { width: colWidth - 2*boxPad, lineGap: 2 });

      // Now draw status line after the last line
      const statusText = receipt.paymentStatus || 'Paid';
      const statusColor = getStatusColor(statusText);
      const statusDisplay = `Status: ${statusText}`;
      // Get the y position after drawing the right lines
      const afterRightLinesY = doc.y;
      // Draw status with a small gap (4px) below the last line
      doc.fillColor(statusColor).font(fontBold).fontSize(9)
         .text(statusDisplay, col2X + boxPad, afterRightLinesY + 4, { width: colWidth - 2*boxPad });

      y = boxY + boxHeight + 12;

      // ---------- 8. Date Information ----------
      const dueDate = formatDate(receipt.monthlyPaymentDate || receipt.rentDueDate);
      const paidDate = formatDate(receipt.paidDate);
      ensureSpace(38);
      const dateY = y;
      doc.save()
        .fillColor('#f8faff')
        .roundedRect(margin, dateY, contentWidth, 36, 6)
        .fill()
        .strokeColor('#d0dceb')
        .lineWidth(0.5)
        .roundedRect(margin, dateY, contentWidth, 36, 6)
        .stroke()
        .restore();
      doc.fillColor('#1f3a4b').font(fontBold).fontSize(10)
         .text('DATE INFORMATION', margin + 12, dateY + 4);
      doc.font(fontRegular).fontSize(9).fillColor('#3d4f5f')
         .text(`Rent Due Date: ${dueDate}`, margin + 160, dateY + 4, { width: 280 })
         .text(`Payment Received On: ${paidDate}`, margin + 160, dateY + 20, { width: 280 });

      y = dateY + 36 + 12;

      // ---------- 9. Amount Table ----------
      const amountRows = [
        { label: 'Monthly Rent', value: receipt.amount || 0, always: true },
        { label: 'Electricity', value: receipt.electricityCharges || 0 },
        { label: 'Water', value: receipt.waterCharges || 0 },
        { label: 'Maintenance', value: receipt.maintenanceCharges || 0 },
        { label: 'Security Deposit', value: receipt.securityDeposit || 0 },
        { label: 'Previous Due', value: receipt.previousBalance || 0 },
        { label: 'Discount', value: -(receipt.discount || 0) }
      ];
      const displayRows = amountRows.filter(r => r.always || r.value !== 0);

      const rowH = 22;
      const headerHt = 24;
      let totalRows = displayRows.length + 1; // Total
      totalRows += 1; // Amount Paid
      if ((receipt.balanceDue || 0) > 0) totalRows += 1;

      const tableHeight = headerHt + totalRows * rowH + 4;
      ensureSpace(tableHeight + 12);
      const tableX = margin;
      const tableW = contentWidth;
      const col1W = tableW * 0.7;
      const col2W = tableW * 0.3;

      // Header
      doc.save()
        .fillColor('#eaf0f8')
        .roundedRect(tableX, y, tableW, headerHt, 4)
        .fill()
        .restore();
      doc.fillColor('#1f3a4b').font(fontBold).fontSize(10)
         .text('Particulars', tableX + 10, y + 6, { width: col1W - 12 })
         .text('Amount', tableX + col1W + 4, y + 6, { width: col2W - 12, align: 'right' });

      let rowY = y + headerHt;
      let idx = 0;
      displayRows.forEach(r => {
        const isAlt = idx % 2 === 1;
        if (isAlt) {
          doc.save()
            .fillColor('#fafcff')
            .roundedRect(tableX, rowY, tableW, rowH, 3)
            .fill()
            .restore();
        }
        doc.font(fontRegular).fontSize(9).fillColor('#1f3a4b')
           .text(r.label, tableX + 10, rowY + 4, { width: col1W - 12 })
           .text(formatCurrency(r.value, useUnicodeFont), tableX + col1W + 4, rowY + 4, { width: col2W - 12, align: 'right' });
        rowY += rowH;
        idx++;
      });

      // Total
      const totalAmount = receipt.totalAmount || 0;
      doc.save()
        .fillColor('#eaf0f8')
        .roundedRect(tableX, rowY, tableW, rowH, 3)
        .fill()
        .restore();
      doc.font(fontBold).fontSize(9).fillColor('#1f3a4b')
         .text('Total Amount', tableX + 10, rowY + 4, { width: col1W - 12 })
         .text(formatCurrency(totalAmount, useUnicodeFont), tableX + col1W + 4, rowY + 4, { width: col2W - 12, align: 'right' });
      rowY += rowH;

      // Amount Paid
      const paidAmount = receipt.amountPaid || 0;
      doc.save()
        .fillColor('#e1f0fa')
        .roundedRect(tableX, rowY, tableW, rowH, 3)
        .fill()
        .restore();
      doc.font(fontBold).fontSize(9).fillColor('#1a5e7a')
         .text('Amount Paid', tableX + 10, rowY + 4, { width: col1W - 12 })
         .text(formatCurrency(paidAmount, useUnicodeFont), tableX + col1W + 4, rowY + 4, { width: col2W - 12, align: 'right' });
      rowY += rowH;

      // Balance Due
      if ((receipt.balanceDue || 0) > 0) {
        doc.save()
          .fillColor('#fff4f0')
          .roundedRect(tableX, rowY, tableW, rowH, 3)
          .fill()
          .restore();
        doc.font(fontBold).fontSize(9).fillColor('#c7452b')
           .text('Balance Due', tableX + 10, rowY + 4, { width: col1W - 12 })
           .text(formatCurrency(receipt.balanceDue, useUnicodeFont), tableX + col1W + 4, rowY + 4, { width: col2W - 12, align: 'right' });
        rowY += rowH;
      }

      y = rowY + 8;

      // ---------- 10. Amount in Words ----------
      const wordsText = receipt.amountInWords || '--';
      ensureSpace(20);
      doc.font(fontBold).fontSize(9).fillColor('#1f3a4b')
         .text('Amount in Words:', margin, y);
      doc.font(fontBold).fontSize(9).fillColor('#1f3a4b')
         .text(wordsText, margin + 120, y, { width: contentWidth - 130 });
      y = doc.y + 8;

      // ---------- 11. Notes ----------
      if (receipt.notes && receipt.notes.trim()) {
        ensureSpace(16);
        doc.font(fontBold).fontSize(9).fillColor('#1f3a4b')
           .text('Notes:', margin, y);
        doc.font(fontRegular).fontSize(9).fillColor('#3d4f5f')
           .text(receipt.notes, margin + 50, y, { width: contentWidth - 60 });
        y = doc.y + 8;
      }

      // ---------- 12. QR Code & Verification Hash (conditional) ----------
      if (qrCodeDataUrl) {
        const qrSize = 95;
        const qrX = pageWidth - margin - qrSize;
        const qrY = y + 10;

        ensureSpace(qrSize + 60);

        doc.image(qrCodeDataUrl, qrX, qrY, { width: qrSize, height: qrSize });
        doc.font(fontRegular).fontSize(8).fillColor('#4d6272')
           .text('Scan to Verify', qrX, qrY - 12, { align: 'center', width: qrSize });

        const fullHash = receipt.verificationHash || 'N/A';
        const shortHashText = shortHash(fullHash);
        doc.font(fontBold).fontSize(8).fillColor('#1f3a4b')
           .text('Verification', margin, qrY + 4);
        doc.font(fontRegular).fontSize(8).fillColor('#4d6272')
           .text(`ID: ${shortHashText}`, margin, qrY + 18, { width: qrX - margin - 10 });

        const nextDue = receipt.nextDueDate ? formatDate(receipt.nextDueDate) : null;
        if (nextDue) {
          doc.font(fontRegular).fontSize(8).fillColor('#4d6272')
             .text(`Next Rent Due: ${nextDue}`, margin, qrY + qrSize - 20, { width: qrX - margin - 10 });
        }
        if ((receipt.securityDeposit || 0) > 0) {
          doc.font(fontRegular).fontSize(8).fillColor('#4d6272')
             .text(`Security Deposit: ${formatCurrency(receipt.securityDeposit, useUnicodeFont)}`, margin, qrY + qrSize - 8, { width: qrX - margin - 10 });
        }

        y = Math.max(qrY + qrSize + 16, doc.y + 10);
      } else {
        // No QR – just draw verification hash and other info as plain text lines
        const fullHash = receipt.verificationHash || 'N/A';
        const shortHashText = shortHash(fullHash);
        ensureSpace(40);
        doc.font(fontBold).fontSize(9).fillColor('#1f3a4b')
           .text('Verification ID:', margin, y);
        doc.font(fontRegular).fontSize(9).fillColor('#4d6272')
           .text(shortHashText, margin + 100, y, { width: contentWidth - 110 });
        y = doc.y + 6;

        const nextDue = receipt.nextDueDate ? formatDate(receipt.nextDueDate) : null;
        if (nextDue) {
          doc.font(fontRegular).fontSize(9).fillColor('#4d6272')
             .text(`Next Rent Due: ${nextDue}`, margin, y);
          y = doc.y + 6;
        }
        if ((receipt.securityDeposit || 0) > 0) {
          doc.font(fontRegular).fontSize(9).fillColor('#4d6272')
             .text(`Security Deposit: ${formatCurrency(receipt.securityDeposit, useUnicodeFont)}`, margin, y);
          y = doc.y + 6;
        }
        y += 4;
      }

      // ---------- 13. Footer ----------
      ensureSpace(40);
      doc.moveTo(margin, y)
         .lineTo(pageWidth - margin, y)
         .strokeColor('#c8d6e5')
         .lineWidth(1)
         .stroke();
      y += 6;

      const pgNameFooter = user.pgName || 'our PG';
      doc.font(fontBold).fontSize(9).fillColor('#1f3a4b')
         .text(`Thank you for staying with ${pgNameFooter}`, margin, y, { align: 'center', width: contentWidth });
      y = doc.y + 4;

      if (user.pgContact) {
        doc.font(fontRegular).fontSize(8).fillColor('#4d6272')
           .text(`For queries: ${user.pgContact}`, margin, y, { align: 'center', width: contentWidth });
        y = doc.y + 4;
      }

      doc.font(fontRegular).fontSize(8).fillColor('#4d6272')
         .text('This is a computer-generated receipt and does not require a physical signature.',
               margin, y, { align: 'center', width: contentWidth });

      doc.end();

    } catch (error) {
      reject(error);
    }
  });
};

module.exports = { generateReceiptPDF };