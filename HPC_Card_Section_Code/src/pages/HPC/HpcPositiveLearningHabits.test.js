import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcPositiveLearningHabits from "./HpcPositiveLearningHabits";
import {
  fetchHpcSettingsAndStudents,
  getHpcPositiveLearningHabitsAssessment,
  getHpcRecords,
} from "./hpcService";

jest.mock("./hpcService", () => {
  const actual = jest.requireActual("./hpcService");
  return {
    ...actual,
    fetchHpcSettingsAndStudents: jest.fn(),
  };
});

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => {
  const actual = jest.requireActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({
      stageId: "foundational",
      classNumber: "1",
      studentKey: "student-1",
    }),
    useSearchParams: () => [
      new URLSearchParams("academicYear=2026-2027&studentName=Ravi%20Kumar%20Patil"),
    ],
  };
});

const adminUser = {
  status:
    "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764",
};

describe("Positive Learning Habits assessment", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    localStorage.setItem("classDiv", JSON.stringify({ "Class I": { A: true } }));
    mockNavigate.mockClear();
    fetchHpcSettingsAndStudents.mockResolvedValue({
      defaultSettings: { defaultYear: "2026-2027" },
      students: [
        {
          id: "student-1",
          rollNo: "1",
          stdName: "Ravi",
          stdFather: "Kumar",
          stdSurname: "Patil",
          currentClass: "Class I",
          educationalYear: "2026-2027",
        },
      ],
    });
  });

  it("loads page 5.1 section and three competency rows", async () => {
    render(<HpcPositiveLearningHabits user={adminUser} />);
    expect(
      await screen.findByText("क्षेत्र क्र. 5.1 – सकारात्मक अध्ययन सवयी")
    ).toBeTruthy();
    expect(screen.getByText("जाणिवाग्रहण")).toBeTruthy();
    expect(screen.getByText("संवेदनशीलता")).toBeTruthy();
    expect(screen.getByText("सर्जनशीलता")).toBeTruthy();
  });

  it("saves a session-specific rubric and teacher feedback", async () => {
    render(<HpcPositiveLearningHabits user={adminUser} />);
    await screen.findByText("क्षेत्र क्र. 5.1 – सकारात्मक अध्ययन सवयी");

    fireEvent.change(
      screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"),
      { target: { value: "अभ्यासाची नियोजनपूर्वक कृती" } }
    );
    fireEvent.change(screen.getByLabelText("शिक्षक अभिप्राय"), {
      target: { value: "विद्यार्थी नियोजन करून काम पूर्ण करतो." },
    });
    fireEvent.click(screen.getAllByRole("radio")[0]);
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(await screen.findByRole("status")).toBeTruthy();
    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      const assessment =
        getHpcPositiveLearningHabitsAssessment(record, "Session 1");
      expect(assessment.activities).toBe("अभ्यासाची नियोजनपूर्वक कृती");
      expect(assessment.teacherFeedback).toContain("नियोजन");
      expect(assessment.rubric.awareness).toBe("सिद्ध");
    });
  });

  it("keeps Session 2 separate from Session 1", async () => {
    render(<HpcPositiveLearningHabits user={adminUser} />);
    await screen.findByText("क्षेत्र क्र. 5.1 – सकारात्मक अध्ययन सवयी");
    fireEvent.click(screen.getByRole("button", { name: "सत्र २" }));
    await waitFor(() => {
      expect(
        screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम")
      ).toBeTruthy();
    });
    fireEvent.change(
      screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"),
      { target: { value: "दुसऱ्या सत्राची अध्ययन सवय" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      expect(
        getHpcPositiveLearningHabitsAssessment(record, "Session 1") || null
      ).toBeNull();
      expect(
        getHpcPositiveLearningHabitsAssessment(record, "Session 2").activities
      ).toBe("दुसऱ्या सत्राची अध्ययन सवय");
    });
  });
});
