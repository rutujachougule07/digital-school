jest.mock("jspdf", () => ({
  jsPDF: jest.fn(),
}));

import { jsPDF } from "jspdf";
import {
  buildQuestionPaperHtml,
  downloadAptitudeStudentReportPdf,
} from "./examPrint";

describe("question paper PDF content", () => {
  it("includes the four choices for an MCQ", () => {
    const html = buildQuestionPaperHtml({
      testName: "Fractions",
      className: "Class I",
      division: "A",
      subject: "Mathematics",
      questions: [
        {
          type: "MCQ",
          text: "What is 1/2 + 1/2?",
          options: ["0", "1", "2", "3"],
          marks: 1,
        },
      ],
    });

    expect(html).toContain("A. 0");
    expect(html).toContain("B. 1");
    expect(html).toContain("C. 2");
    expect(html).toContain("D. 3");
  });

  it("exports the structured score profile, radar chart, and multiple PDF pages", () => {
    let pageCount = 1;
    const doc = {
      internal: {
        getNumberOfPages: () => pageCount,
        pageSize: {
          getWidth: () => 210,
          getHeight: () => 297,
        },
      },
      setFont: jest.fn(),
      setFontSize: jest.fn(),
      setTextColor: jest.fn(),
      setFillColor: jest.fn(),
      setLineWidth: jest.fn(),
      text: jest.fn(),
      setDrawColor: jest.fn(),
      line: jest.fn(),
      splitTextToSize: (text) => [text],
      rect: jest.fn(),
      roundedRect: jest.fn(),
      circle: jest.fn(),
      addImage: jest.fn(),
      addPage: jest.fn(() => {
        pageCount += 1;
      }),
      setPage: jest.fn(),
      save: jest.fn(),
    };
    jsPDF.mockImplementation(() => doc);

    downloadAptitudeStudentReportPdf({
      reportId: "CAREER-20261214-ABCD1234",
      generatedAt: "2026-12-14T00:00:00.000Z",
      studentName: "Ravi Patil",
      className: "Class I",
      division: "A",
      testName: "Career Interest Test",
      completedAt: "2026-12-14T00:00:00.000Z",
      student: {
        id: "S-1",
        age: 16,
        qualification: "Class X",
        collegeName: "",
      },
      assessment: {
        obtainedMarks: 16,
        maximumMarks: 20,
        percentage: 80,
        performanceLevel: "Very Good",
        categoryScored: true,
        categoryScores: [
          {
            id: "logicalReasoning",
            name: "Logical Reasoning",
            obtainedMarks: 5,
            maximumMarks: 5,
            percentage: 100,
            performanceLevel: "Excellent",
          },
          {
            id: "numericalAbility",
            name: "Numerical Ability",
            obtainedMarks: 4,
            maximumMarks: 5,
            percentage: 80,
            performanceLevel: "Very Good",
          },
          ...["Verbal Ability", "Analytical Thinking", "Spatial Ability", "Technical Aptitude"]
            .map((name) => ({
              name,
              obtainedMarks: null,
              maximumMarks: 0,
              percentage: null,
              performanceLevel: "Not assessed",
            })),
        ],
      },
      insights: {
        strengths: [{ message: "Strong logical reasoning (100%)." }],
        improvementAreas: [{ category: "Numerical Ability", percentage: 80, message: "Keep practising." }],
        recommendations: [{
          title: "Software Developer",
          matchPercentage: 90,
          explanation: "This path uses reasoning.",
          matchingAreas: ["Logical Reasoning"],
          skills: ["Problem solving"],
        }],
      },
      teacherNotes: "Discuss interests.",
    }, "data:image/png;base64,chart-image");

    expect(jsPDF).toHaveBeenCalledWith({
      orientation: "portrait",
      format: "a4",
      unit: "mm",
    });
    expect(doc.text.mock.calls.flat().join(" ")).toContain("16 / 20 marks");
    expect(doc.addImage).toHaveBeenCalledWith(
      "data:image/png;base64,chart-image",
      "PNG",
      14,
      expect.any(Number),
      82,
      66
    );
    expect(doc.addPage).toHaveBeenCalled();
    expect(doc.text.mock.calls.flat().join(" ")).toContain("does not determine a student's career");
    expect(doc.save).toHaveBeenCalledWith(
      "Ravi Patil-Career Interest Test-career-aptitude-report.pdf"
    );
  });
});
