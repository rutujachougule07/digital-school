import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { fetchStudentsByClassDivision } from "../Attendance/attendanceService";
import { downloadAptitudeStudentReportPdf } from "./examPrint";
import {
  getAptitudeReports,
  saveAptitudeTest,
} from "./aptitudeStorage";
import AptitudeTestReport from "./AptitudeTestReport";

jest.mock("../Attendance/attendanceService", () => {
  const actual = jest.requireActual("../Attendance/attendanceService");
  return {
    ...actual,
    fetchStudentsByClassDivision: jest.fn(),
  };
});

jest.mock("react-chartjs-2", () => {
  const ReactModule = require("react");
  return {
    Radar: ReactModule.forwardRef(() => null),
  };
});

jest.mock("./examPrint", () => ({
  downloadAptitudeStudentReportPdf: jest.fn(),
}));

const student = {
  id: "student-1",
  currentClass: "Class I",
  division: "A",
  rollNo: "1",
  stdName: "Ravi",
  stdFather: "Kumar",
  stdSurname: "Patil",
  dob: "2010-01-01",
  stdPhoto: "https://example.test/student.jpg",
};

describe("career aptitude assessment report", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    localStorage.setItem("classDiv", JSON.stringify({ "Class I": { A: true } }));
    fetchStudentsByClassDivision.mockResolvedValue([student]);
    downloadAptitudeStudentReportPdf.mockClear();
    saveAptitudeTest("school-1", {
      testName: "Career Interest Test",
      className: "All Classes",
      division: "All Divisions",
      totalMarks: 10,
      questions: [
        { id: "q1", category: "logicalReasoning", marks: 5 },
        { id: "q2", category: "numericalAbility", marks: 5 },
      ],
    });
  });

  it("calculates, saves, displays, and exports a report from entered category marks", async () => {
    const { unmount } = render(<AptitudeTestReport />);
    fireEvent.change(screen.getByLabelText("Class"), {
      target: { value: "Class I" },
    });
    fireEvent.change(screen.getByLabelText("Division"), {
      target: { value: "A" },
    });

    await screen.findByText("1 — Ravi Kumar Patil");
    fireEvent.change(screen.getByLabelText("Student"), {
      target: { value: "student-1" },
    });
    fireEvent.change(screen.getByLabelText("Logical Reasoning (max 5)"), {
      target: { value: "6" },
    });
    fireEvent.click(screen.getByText("Generate and save report"));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Logical Reasoning marks must be between 0 and 5."
    );
    expect(getAptitudeReports("school-1")).toHaveLength(0);

    fireEvent.change(screen.getByLabelText("Logical Reasoning (max 5)"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("Numerical Ability (max 5)"), {
      target: { value: "3" },
    });
    fireEvent.change(
      screen.getByLabelText("Teacher guidance / notes (optional)"),
      { target: { value: "Discuss design and technology pathways." } }
    );
    fireEvent.click(screen.getByText("Generate and save report"));

    expect(await screen.findByRole("status")).toBeTruthy();
    expect(await screen.findAllByText("Career Aptitude Assessment Report")).toHaveLength(2);
    expect(screen.getByRole("img", { name: "Overall aptitude score 80%" })).toBeTruthy();
    expect(screen.getByText("Software Developer")).toBeTruthy();
    expect(
      screen.getByLabelText("Teacher guidance / notes (optional)").value
    ).toBe("Discuss design and technology pathways.");

    const savedReports = getAptitudeReports("school-1");
    expect(savedReports).toHaveLength(1);
    expect(savedReports[0]).toMatchObject({
      studentName: "Ravi Kumar Patil",
      testName: "Career Interest Test",
      assessment: {
        obtainedMarks: 8,
        maximumMarks: 10,
        percentage: 80,
      },
    });
    expect(savedReports[0].assessment.categoryScores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "logicalReasoning", percentage: 100 }),
        expect.objectContaining({ id: "numericalAbility", percentage: 60 }),
      ])
    );

    fireEvent.click(screen.getByRole("button", { name: "Download PDF" }));
    await waitFor(() => {
      expect(downloadAptitudeStudentReportPdf).toHaveBeenCalledWith(
        expect.objectContaining({ reportId: savedReports[0].reportId }),
        ""
      );
    });

    unmount();
    render(<AptitudeTestReport />);
    fireEvent.change(screen.getByLabelText("Class"), {
      target: { value: "Class I" },
    });
    fireEvent.change(screen.getByLabelText("Division"), {
      target: { value: "A" },
    });
    await screen.findByText("1 — Ravi Kumar Patil");
    fireEvent.change(screen.getByLabelText("Student"), {
      target: { value: "student-1" },
    });
    const historySelect = await screen.findByLabelText("Previous assessment reports");
    await waitFor(() => expect(historySelect.options).toHaveLength(2));
    fireEvent.change(historySelect, { target: { value: savedReports[0].reportId } });
    expect(screen.getByRole("img", { name: "Overall aptitude score 80%" })).toBeTruthy();
  });

  it("does not invent category scores for an older total-only test", async () => {
    saveAptitudeTest("school-1", {
      testName: "Legacy Career Test",
      className: "Class I",
      division: "A",
      totalMarks: 10,
      questions: [{ id: "old-q1", marks: 10 }],
    });

    render(<AptitudeTestReport />);
    fireEvent.change(screen.getByLabelText("Class"), {
      target: { value: "Class I" },
    });
    fireEvent.change(screen.getByLabelText("Division"), {
      target: { value: "A" },
    });
    await screen.findByText("1 — Ravi Kumar Patil");
    fireEvent.change(screen.getByLabelText("Student"), {
      target: { value: "student-1" },
    });
    fireEvent.change(screen.getByLabelText("Aptitude test"), {
      target: { value: "Legacy Career Test" },
    });
    fireEvent.change(screen.getByLabelText("Marks achieved (max 10)"), {
      target: { value: "8" },
    });
    fireEvent.click(screen.getByText("Generate and save report"));

    expect(screen.getByRole("img", { name: "Overall aptitude score 80%" })).toBeTruthy();
    expect(screen.getByText(/did not measure aptitude categories/i)).toBeTruthy();
    expect(getAptitudeReports("school-1")).toHaveLength(1);
    expect(getAptitudeReports("school-1")[0].assessment.categoryScored).toBe(false);
  });
});
