import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export const downloadInventoryPdf = (rows, columns, fileName, title) => {
  try {
    const orientation = columns.length > 6 ? "landscape" : "portrait";
    const doc = new jsPDF({ orientation, unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    doc.setFontSize(16);
    doc.setTextColor(3, 54, 94);
    doc.text(title, pageWidth / 2, 15, { align: "center" });

    const body = rows.length
      ? rows.map((row) => columns.map((column) => row[column.key] ?? ""))
      : [["No records found.", ...Array(Math.max(columns.length - 1, 0)).fill("")]];
    autoTable(doc, {
      head: [columns.map((column) => column.label)],
      body,
      startY: 22,
      margin: { left: 10, right: 10, bottom: 14 },
      styles: {
        font: "helvetica",
        fontSize: columns.length > 6 ? 7 : 9,
        cellPadding: 2,
        overflow: "linebreak",
      },
      headStyles: { fillColor: [11, 91, 148], textColor: 255 },
      alternateRowStyles: { fillColor: [245, 248, 251] },
      didDrawPage: () => {
        doc.setFontSize(8);
        doc.setTextColor(100);
        doc.text(
          `Page ${doc.internal.getNumberOfPages()}`,
          pageWidth - 10,
          pageHeight - 5,
          { align: "right" }
        );
      },
    });

    doc.save(fileName);
  } catch (error) {
    console.error("Inventory PDF download failed:", error);
    const message = error instanceof Error ? error.message : String(error);
    window.alert(`PDF download failed: ${message}`);
  }
};
