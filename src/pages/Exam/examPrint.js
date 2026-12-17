import { jsPDF } from "jspdf";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const getSchoolDetails = () => ({
  name: localStorage.getItem("schoolName") || "School",
  logo: localStorage.getItem("schoolLogo") || "",
});

const getAnswerLines = (type) => {
  if (type === "Long Answer") return 6;
  if (type === "Short Answer") return 3;
  return 1;
};

const getQuestionType = (question) =>
  question.type || ((question.options || []).length > 0 ? "MCQ" : "Short Answer");

const renderQuestionHtml = (question, index) => {
  const type = getQuestionType(question);
  const options =
    type === "MCQ"
      ? `<div class="options">${(question.options || [])
          .filter(Boolean)
          .map((option, optionIndex) => `<span>${String.fromCharCode(65 + optionIndex)}. ${escapeHtml(option)}</span>`)
          .join("")}</div>`
      : type === "True/False"
        ? '<div class="options"><span>True</span><span>False</span></div>'
        : "";
  const answerLines = Array.from(
    { length: getAnswerLines(type) },
    () => '<div class="answer-line"></div>'
  ).join("");

  return `<section class="question">
    <div class="question-title"><span>${index + 1}. ${escapeHtml(question.text || question.question)}</span><strong>${escapeHtml(question.marks)} marks</strong></div>
    ${options}${answerLines}
  </section>`;
};

export const buildQuestionPaperHtml = (test) => {
  const school = getSchoolDetails();
  const logo = school.logo
    ? `<img class="school-logo" src="${escapeHtml(school.logo)}" alt="School logo">`
    : "";
  const questions = (test.questions || [])
    .map(renderQuestionHtml)
    .join("");

  return `<!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>${escapeHtml(test.testName || "Question Paper")}</title>
        <style>
          @page { size: A4; margin: 16mm; }
          * { box-sizing: border-box; }
          body { color: #172b3a; font: 12pt Arial, sans-serif; margin: 0; }
          .school-header { align-items: center; border-bottom: 2px solid #164f85; display: flex; gap: 14px; justify-content: center; margin-bottom: 14px; padding-bottom: 10px; text-align: center; }
          .school-logo { height: 58px; max-width: 72px; object-fit: contain; }
          h1 { font-size: 19pt; margin: 0 0 4px; }
          h2 { font-size: 15pt; margin: 12px 0; text-align: center; }
          .metadata { border: 1px solid #9aabb8; display: grid; grid-template-columns: 1fr 1fr; margin: 10px 0; padding: 10px; row-gap: 9px; }
          .student-line { border-bottom: 1px solid #526574; display: inline-block; min-width: 150px; }
          .instructions { margin: 12px 0; white-space: pre-wrap; }
          .question { break-inside: avoid; margin: 16px 0; }
          .question-title { align-items: flex-start; display: flex; gap: 12px; justify-content: space-between; }
          .question-title strong { flex: 0 0 auto; font-size: 10pt; }
          .options { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 8px 0; }
          .answer-line { border-bottom: 1px solid #d5dce1; height: 23px; margin-top: 2px; }
          @media print { .question { page-break-inside: avoid; } }
        </style>
      </head>
      <body>
        <header class="school-header">${logo}<div><h1>${escapeHtml(school.name)}</h1><div>Offline Examination</div></div></header>
        <h2>${escapeHtml(test.testName || "Question Paper")}</h2>
        <div class="metadata">
          <div>Student Name: <span class="student-line"></span></div>
          <div>Roll Number: <span class="student-line"></span></div>
          <div>Class &amp; Division: ${escapeHtml(test.className)} - ${escapeHtml(test.division)}</div>
          <div>Subject: ${escapeHtml(test.subject)}</div>
          <div>Exam Date: ${escapeHtml(test.examDate || "-")}</div>
          <div>Duration: ${escapeHtml(test.durationMinutes || "-")} minutes</div>
          <div>Total Marks: ${escapeHtml(test.totalMarks || 0)}</div>
        </div>
        ${test.instructions ? `<div class="instructions"><strong>Instructions:</strong><br>${escapeHtml(test.instructions)}</div>` : ""}
        <main>${questions}</main>
      </body>
    </html>`;
};

const openDocument = (title, html, shouldPrint) => {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    throw new Error("The document window was blocked by the browser.");
  }
  if (shouldPrint) {
    printWindow.onload = () => window.setTimeout(() => printWindow.print(), 100);
  }
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.document.title = title;
};

export const previewQuestionPaper = (test) => {
  openDocument(test.testName || "Question Paper Preview", buildQuestionPaperHtml(test), false);
};

export const printQuestionPaper = (test) => {
  openDocument(test.testName || "Question Paper", buildQuestionPaperHtml(test), true);
};

const addWrappedText = (doc, text, x, y, width, fontSize = 10) => {
  doc.setFontSize(fontSize);
  const lines = doc.splitTextToSize(String(text ?? ""), width);
  const lineHeight = fontSize * 0.42;
  lines.forEach((line) => {
    if (y > 278) {
      doc.addPage();
      y = 18;
    }
    doc.text(line, x, y);
    y += lineHeight;
  });
  return y;
};

const addLogo = (doc, logo) => {
  if (!logo || !logo.startsWith("data:image/")) return;
  const format = logo.startsWith("data:image/png")
    ? "PNG"
    : logo.startsWith("data:image/jpeg") || logo.startsWith("data:image/jpg")
      ? "JPEG"
      : "";
  if (!format) return;
  doc.addImage(logo, format, 14, 10, 20, 20);
};

const addPageNumbers = (doc) => {
  const pageCount = doc.internal.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.text(
      `${page} / ${pageCount}`,
      doc.internal.pageSize.getWidth() - 14,
      doc.internal.pageSize.getHeight() - 8,
      { align: "right" }
    );
  }
};

export const downloadQuestionPaperPdf = (test) => {
  const school = getSchoolDetails();
  const doc = new jsPDF({ format: "a4", unit: "mm" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - 28;
  addLogo(doc, school.logo);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text(school.name, pageWidth / 2, 17, { align: "center" });
  doc.setFontSize(13);
  doc.text(test.testName || "Question Paper", pageWidth / 2, 25, { align: "center" });
  doc.setDrawColor(22, 79, 133);
  doc.line(14, 30, pageWidth - 14, 30);

  let y = 38;
  doc.setFont("helvetica", "normal");
  y = addWrappedText(doc, "Student Name: __________________________     Roll Number: ____________________", 14, y, contentWidth);
  y += 3;
  y = addWrappedText(doc, `Class & Division: ${test.className} - ${test.division}     Subject: ${test.subject}`, 14, y, contentWidth);
  y += 3;
  y = addWrappedText(doc, `Exam Date: ${test.examDate || "-"}     Duration: ${test.durationMinutes || "-"} minutes     Total Marks: ${test.totalMarks || 0}`, 14, y, contentWidth);
  if (test.instructions) {
    y += 4;
    doc.setFont("helvetica", "bold");
    y = addWrappedText(doc, "Instructions:", 14, y, contentWidth);
    doc.setFont("helvetica", "normal");
    y = addWrappedText(doc, test.instructions, 14, y + 1, contentWidth);
  }
  y += 5;

  (test.questions || []).forEach((question, index) => {
  const type = getQuestionType(question);
  const optionLines =
    type === "MCQ"
      ? (question.options || []).filter(Boolean)
      : type === "True/False"
        ? ["True", "False"]
        : [];
  const questionLines = doc.splitTextToSize(
    `${index + 1}. ${question.text || question.question || ""}`,
    contentWidth - 25
  );
  const wrappedOptions = optionLines.flatMap((option, optionIndex) =>
    doc.splitTextToSize(
      `${String.fromCharCode(65 + optionIndex)}. ${option}`,
      contentWidth - 8
    )
  );
  const answerLines = getAnswerLines(type);
  const estimatedHeight =
    questionLines.length * 5 + wrappedOptions.length * 5 + answerLines * 7 + 16;
  if (y + estimatedHeight > 277 && y > 20) {
    doc.addPage();
    y = 18;
  }

  doc.setFont("helvetica", "bold");
  questionLines.forEach((line, lineIndex) => {
    if (y > 278) {
      doc.addPage();
      y = 18;
    }
    doc.text(line, 14, y);
    if (lineIndex === 0) {
      doc.setFontSize(9);
      doc.text(`${question.marks || 0} marks`, pageWidth - 14, y, { align: "right" });
      doc.setFontSize(10);
    }
    y += 5;
  });

  doc.setFont("helvetica", "normal");
  wrappedOptions.forEach((line) => {
    if (y > 278) {
      doc.addPage();
      y = 18;
    }
    doc.text(line, 19, y);
    y += 5;
  });
  for (let line = 0; line < answerLines; line += 1) {
    if (y + 6 > 278) {
      doc.addPage();
      y = 18;
    }
    y += 6;
    doc.setDrawColor(205, 213, 220);
    doc.line(19, y, pageWidth - 14, y);
  }
  y += 7;
  });

  addPageNumbers(doc);
  doc.save(`${(test.testName || "question-paper").replace(/[\\/:*?"<>|]/g, "-")}.pdf`);
};

const buildResultHtml = ({ test, rows, reportTitle, summary }) => {
  const school = getSchoolDetails();
  const logo = school.logo
    ? `<img src="${escapeHtml(school.logo)}" alt="School logo" style="height:54px;max-width:70px;object-fit:contain">`
    : "";
  const resultRows = rows
    .map(
      (row) => `<tr>
        <td>${escapeHtml(row.rollNumber)}</td>
        <td>${escapeHtml(row.studentName)}</td>
        <td>${escapeHtml(row.totalMarks)}</td>
        <td>${escapeHtml(row.obtainedMarks)}</td>
        <td>${escapeHtml(row.percentage)}%</td>
        <td>${escapeHtml(row.grade)}</td>
        <td>${escapeHtml(row.status)}</td>
      </tr>`
    )
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(reportTitle)}</title>
    <style>
      @page { size:A4 landscape; margin:14mm; }
      body { color:#172b3a; font:11pt Arial,sans-serif; }
      header { align-items:center; border-bottom:2px solid #164f85; display:flex; gap:12px; justify-content:center; padding-bottom:10px; text-align:center; }
      h1 { font-size:18pt; margin:0; } h2 { font-size:14pt; text-align:center; }
      .meta { margin:12px 0; } table { border-collapse:collapse; width:100%; }
      th,td { border:1px solid #788894; padding:6px; text-align:left; }
      th { background:#e9f1f8; } .summary { margin:12px 0; }
    </style></head><body>
      <header>${logo}<div><h1>${escapeHtml(school.name)}</h1><div>Examination Result</div></div></header>
      <h2>${escapeHtml(reportTitle)}</h2>
      <div class="meta">${escapeHtml(test.testName)} | ${escapeHtml(test.className)} - ${escapeHtml(test.division)} | ${escapeHtml(test.subject)} | Total Marks: ${escapeHtml(test.totalMarks)}</div>
      <div class="summary">${escapeHtml(summary)}</div>
      <table><thead><tr><th>Roll Number</th><th>Student Name</th><th>Total Marks</th><th>Obtained</th><th>Percentage</th><th>Grade</th><th>Status</th></tr></thead><tbody>${resultRows}</tbody></table>
    </body></html>`;
};

export const printResultReport = (report) => {
  openDocument(report.reportTitle, buildResultHtml(report), true);
};

export const downloadResultReportPdf = (report) => {
  const school = getSchoolDetails();
  const doc = new jsPDF({ orientation: "landscape", format: "a4", unit: "mm" });
  const width = doc.internal.pageSize.getWidth();
  addLogo(doc, school.logo);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(school.name, width / 2, 17, { align: "center" });
  doc.setFontSize(12);
  doc.text(report.reportTitle, width / 2, 25, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(
    `${report.test.testName} | ${report.test.className} - ${report.test.division} | ${report.test.subject} | Total Marks: ${report.test.totalMarks}`,
    14,
    33
  );
  doc.text(report.summary, 14, 40);

  const columns = [
    { label: "Roll Number", x: 14, width: 25 },
    { label: "Student Name", x: 39, width: 62 },
    { label: "Total", x: 101, width: 22 },
    { label: "Obtained", x: 123, width: 25 },
    { label: "Percentage", x: 148, width: 30 },
    { label: "Grade", x: 178, width: 20 },
    { label: "Status", x: 198, width: 24 },
  ];
  let y = 51;
  doc.setFont("helvetica", "bold");
  columns.forEach((column) => doc.text(column.label, column.x, y));
  doc.setDrawColor(130, 145, 156);
  doc.line(14, y + 2, width - 14, y + 2);
  y += 9;
  doc.setFont("helvetica", "normal");

  report.rows.forEach((row) => {
    if (y > 190) {
      doc.addPage();
      y = 20;
    }
    const values = [
      row.rollNumber,
      row.studentName,
      row.totalMarks,
      row.obtainedMarks,
      `${row.percentage}%`,
      row.grade,
      row.status,
    ];
    values.forEach((value, index) => {
      const column = columns[index];
      doc.text(doc.splitTextToSize(String(value ?? ""), column.width - 2), column.x, y);
    });
    doc.line(14, y + 3, width - 14, y + 3);
    y += 9;
  });

  addPageNumbers(doc);
  doc.save(`${report.reportTitle.replace(/[\\/:*?"<>|]/g, "-")}.pdf`);
};

export const downloadAptitudeStudentReportPdf = (report, chartImage = "") => {
  const doc = new jsPDF({ orientation: "portrait", format: "a4", unit: "mm" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 44;

  const drawPageHeader = (isFirstPage) => {
    if (isFirstPage) {
      doc.setFillColor(18, 53, 91);
      doc.rect(0, 0, pageWidth, 37, "F");
      doc.setFillColor(255, 255, 255);
      doc.circle(pageWidth - 25, 16, 8, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text("CAREER GUIDANCE  |  STUDENT DEVELOPMENT", margin, 10);
      doc.setFontSize(17);
      doc.text("Career Aptitude Assessment Report", margin, 20);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text("Know Your Strengths. Choose Your Future.", margin, 27);
      doc.setFontSize(8);
      doc.text(`Assessment date: ${new Date(report.generatedAt).toLocaleDateString()}`, margin, 33);
      doc.text(`Report ID: ${report.reportId}`, pageWidth - margin, 33, { align: "right" });
      doc.setTextColor(18, 53, 91);
      doc.setFontSize(7);
      doc.text("CG", pageWidth - 25, 17.5, { align: "center" });
      doc.setTextColor(35, 54, 75);
    } else {
      doc.setTextColor(18, 53, 91);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text("CAREER APTITUDE ASSESSMENT REPORT", margin, 12);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(report.reportId, pageWidth - margin, 12, { align: "right" });
      doc.setDrawColor(220, 230, 242);
      doc.line(margin, 16, pageWidth - margin, 16);
      doc.setTextColor(35, 54, 75);
    }
  };

  const nextPage = () => {
    doc.addPage();
    drawPageHeader(false);
    y = 23;
  };

  const ensureSpace = (height) => {
    if (y + height > pageHeight - 19) nextPage();
  };

  const addSection = (title) => {
    ensureSpace(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(18, 53, 91);
    doc.text(title, margin, y);
    doc.setDrawColor(209, 224, 240);
    doc.line(margin, y + 2, pageWidth - margin, y + 2);
    y += 9;
    doc.setTextColor(35, 54, 75);
  };

  const addParagraph = (text, fontSize = 9, lineWidth = contentWidth) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(String(text || ""), lineWidth);
    const lineHeight = fontSize * 0.46;
    for (let index = 0; index < lines.length; index += 1) {
      ensureSpace(lineHeight + 1);
      doc.text(lines[index], margin, y);
      y += lineHeight;
    }
    y += 2;
  };

  drawPageHeader(true);
  addSection("Student information");
  doc.setFillColor(241, 247, 254);
  doc.roundedRect(margin, y - 2, contentWidth, 33, 2, 2, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const studentFields = [
    [`Student name: ${report.studentName}`, `Student ID: ${report.student.id || "Not recorded"}`],
    [`Age: ${report.student.age ? `${report.student.age} years` : "Not recorded"}`, `Education: ${report.student.qualification || "Not recorded"}`],
    [`College: ${report.student.collegeName || "Not recorded"}`, `Class & division: ${report.className} - ${report.division}`],
    [`Test: ${report.testName}`, `Test completion date: ${new Date(report.completedAt).toLocaleDateString()}`],
  ];
  studentFields.forEach((row, index) => {
    const fieldY = y + index * 6.7 + 4;
    doc.text(doc.splitTextToSize(row[0], contentWidth / 2 - 8), margin + 5, fieldY);
    doc.text(doc.splitTextToSize(row[1], contentWidth / 2 - 8), margin + contentWidth / 2, fieldY);
  });
  y += 37;

  addSection("Overall performance");
  doc.setFillColor(241, 247, 254);
  doc.roundedRect(margin, y - 2, contentWidth, 31, 2, 2, "F");
  doc.setDrawColor(36, 95, 186);
  doc.setLineWidth(3);
  doc.circle(margin + 18, y + 13, 10);
  doc.setLineWidth(0.2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(18, 53, 91);
  doc.text(`${report.assessment.percentage}%`, margin + 18, y + 15, { align: "center" });
  doc.setFontSize(10);
  doc.text(
    `${report.assessment.obtainedMarks} / ${report.assessment.maximumMarks} marks`,
    margin + 37,
    y + 9
  );
  doc.setFontSize(9);
  doc.setTextColor(36, 95, 186);
  doc.text(report.assessment.performanceLevel, margin + 37, y + 17);
  doc.setTextColor(35, 54, 75);
  y += 36;
  addParagraph(
    `${report.studentName} achieved ${report.assessment.percentage}% overall (${report.assessment.performanceLevel}). This score is calculated from the marks recorded for this assessment.`
  );

  addSection("Aptitude assessment scores");
  if (report.assessment.categoryScored) {
    report.assessment.categoryScores.forEach((score) => {
      ensureSpace(17);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.text(score.name, margin, y);
      doc.setFont("helvetica", "normal");
      doc.text(
        score.percentage === null
          ? "Not assessed"
          : `${score.obtainedMarks} / ${score.maximumMarks}  |  ${score.percentage}%  |  ${score.performanceLevel}`,
        pageWidth - margin,
        y,
        { align: "right" }
      );
      y += 3;
      doc.setFillColor(231, 239, 248);
      doc.roundedRect(margin, y, contentWidth, 3, 1, 1, "F");
      if (score.percentage !== null) {
        doc.setFillColor(36, 95, 186);
        doc.roundedRect(
          margin,
          y,
          Math.max(0.5, (contentWidth * score.percentage) / 100),
          3,
          1,
          1,
          "F"
        );
      }
      y += 9;
    });
  } else {
    addParagraph("Category-level marks were not recorded for this older test. Category scores and career matches are therefore not inferred.");
  }

  if (chartImage && report.assessment.categoryScored) {
    ensureSpace(74);
    addSection("Skills overview");
    doc.addImage(chartImage, "PNG", margin, y, 82, 66);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(
      "The radar chart shows only categories measured by this test.",
      margin + 89,
      y + 12,
      { maxWidth: contentWidth - 89 }
    );
    y += 70;
  }

  addSection("Strengths identified");
  if (report.insights.strengths.length) {
    report.insights.strengths.forEach((strength) => addParagraph(`• ${strength.message}`, 9));
  } else {
    addParagraph("No category reached the strong-performance threshold in this assessment.");
  }

  addSection("Areas for improvement");
  if (report.insights.improvementAreas.length) {
    report.insights.improvementAreas.forEach((area) =>
      addParagraph(`${area.category} (${area.percentage}%): ${area.message}`, 9)
    );
  } else {
    addParagraph("No assessed category is currently below the development threshold.");
  }

  addSection("Career options to explore");
  if (report.insights.recommendations.length) {
    report.insights.recommendations.forEach((career) => {
      ensureSpace(21);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text(`${career.title} (${career.matchPercentage}% across related areas)`, margin, y);
      y += 5;
      addParagraph(
        `${career.explanation} Related strengths: ${career.matchingAreas.join(", ")}. Skills to explore: ${career.skills.join(", ")}.`,
        8.5
      );
    });
  } else {
    addParagraph("No career option met the rule-based strength threshold. Explore a wider range of interests and discuss next steps with a teacher or counsellor.");
  }
  addParagraph(
    "Career interests were not collected in this assessment and are not inferred from aptitude scores.",
    8.5
  );

  addSection("Final assessment and guidance");
  addParagraph(
    `${report.studentName} achieved ${report.assessment.percentage}% overall (${report.assessment.performanceLevel}). ${report.insights.strengths.length ? `Measured strengths: ${report.insights.strengths.map((item) => item.category).join(", ")}.` : "More category scores are needed to identify measured strengths."}`
  );
  addParagraph(
    report.insights.improvementAreas[0]?.message ||
      "Try practical projects in an area of interest and discuss the experience with a teacher or career counsellor."
  );
  addParagraph(
    `Teacher guidance: ${report.teacherNotes || "No additional guidance was entered."}`
  );
  addParagraph(
    "This assessment supports career exploration and discussion. It does not determine a student's career or replace professional counselling.",
    8
  );

  const pageCount = doc.internal.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(215, 225, 237);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(92, 111, 132);
    doc.text("Career guidance report · For discussion and exploration", margin, pageHeight - 9);
    doc.text(`Page ${page} of ${pageCount}`, pageWidth - margin, pageHeight - 9, {
      align: "right",
    });
  }

  const filename = `${report.studentName}-${report.testName}-career-aptitude-report`
    .replace(/[\\/:*?"<>|]/g, "-");
  doc.save(`${filename}.pdf`);
};
