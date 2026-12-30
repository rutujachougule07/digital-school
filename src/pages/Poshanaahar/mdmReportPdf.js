import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export function downloadMdmReportPdf({
  element,
  filename,
  orientation = "landscape",
  language,
}) {
  try {
    if (!element) {
      throw new Error("Report content was not found.");
    }

    if (typeof autoTable !== "function") {
      throw new Error("The PDF table renderer is unavailable.");
    }

    const doc = new jsPDF({ orientation, unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    const contentWidth = pageWidth - margin * 2;
    const signature = element.querySelector(
      ".mdm-chav-signature-section, .mdm-bmi-signature-block, .signature-section"
    );
    const tables = Array.from(element.querySelectorAll("table"));

    if (tables.length === 0) {
      throw new Error("The report does not contain a table to export.");
    }

    const paragraphs = Array.from(element.querySelectorAll("p")).filter(
      (paragraph) =>
        !paragraph.closest("table") &&
        !paragraph.closest(
          ".mdm-chav-signature-section, .mdm-bmi-signature-block, .signature-section"
        ) &&
        paragraph.textContent.trim() &&
        getComputedStyle(paragraph).display !== "none"
    );
    const firstTable = tables[0];
    const beforeTable = paragraphs.filter(
      (paragraph) =>
        paragraph.compareDocumentPosition(firstTable) &
        Node.DOCUMENT_POSITION_FOLLOWING
    );
    const afterTable = paragraphs.filter(
      (paragraph) => !beforeTable.includes(paragraph)
    );
    let cursorY = margin + 2;

    const addParagraph = (paragraph, isHeading = false) => {
      const fontSize = isHeading ? 11 : 9;
      const lines = doc.splitTextToSize(
        paragraph.textContent.trim(),
        contentWidth
      );
      const lineHeight = fontSize * 0.42;
      if (cursorY + lines.length * lineHeight > pageHeight - margin) {
        doc.addPage();
        cursorY = margin + 2;
      }

      doc.setFont("helvetica", isHeading ? "bold" : "normal");
      doc.setFontSize(fontSize);
      doc.text(lines, pageWidth / 2, cursorY, {
        align: "center",
        maxWidth: contentWidth,
      });
      cursorY += lines.length * lineHeight + 1.5;
    };

    beforeTable.forEach((paragraph, index) =>
      addParagraph(paragraph, index === 0)
    );

    tables.forEach((table) => {
      autoTable(doc, {
        html: table,
        includeHiddenHtml: true,
        startY: cursorY,
        margin: { top: margin, right: margin, bottom: margin, left: margin },
        theme: "grid",
        styles: {
          fontSize: orientation === "portrait" ? 6 : 7,
          cellPadding: 1.2,
          overflow: "linebreak",
          valign: "middle",
        },
        headStyles: {
          fillColor: [232, 241, 250],
          textColor: [20, 32, 45],
          lineColor: [80, 95, 110],
          lineWidth: 0.15,
        },
        bodyStyles: {
          textColor: [25, 35, 45],
          lineColor: [130, 140, 150],
          lineWidth: 0.1,
        },
        rowPageBreak: "avoid",
      });
      cursorY = doc.lastAutoTable.finalY + 5;
    });

    afterTable.forEach((paragraph) => addParagraph(paragraph));

    if (signature) {
      const signatureBlocks = signature.classList.contains(
        "mdm-bmi-signature-block"
      )
        ? [signature]
        : Array.from(signature.children).filter((block) =>
            block.textContent.trim()
          );
      const blockWidth = contentWidth / Math.max(signatureBlocks.length, 1);
      const signatureY = cursorY + 22;
      if (signatureY + 20 > pageHeight - margin) {
        doc.addPage();
        cursorY = margin;
      }
      const lineY = cursorY + 22;

      signatureBlocks.forEach((block, index) => {
        const centerX = margin + blockWidth * (index + 0.5);
        const lineWidth = Math.min(45, blockWidth * 0.72);
        const labels = doc.splitTextToSize(
          block.innerText.trim().replace(/\s*\n\s*/g, " / "),
          blockWidth - 4
        );
        doc.setDrawColor(100, 110, 120);
        doc.line(
          centerX - lineWidth / 2,
          lineY,
          centerX + lineWidth / 2,
          lineY
        );
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text(labels, centerX, lineY + 5, {
          align: "center",
          maxWidth: blockWidth - 4,
        });
      });
    }

    const safeFilename = filename.replace(/[<>:"/\\|?*]+/g, "-");
    doc.save(safeFilename);
  } catch (error) {
    console.error(`Failed to download PDF "${filename}":`, error);
    window.alert(
      language === "English"
        ? "Could not download the PDF. Please try again."
        : "PDF डाउनलोड करता आले नाही. कृपया पुन्हा प्रयत्न करा."
    );
  }
}
