import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcLanguageLiteracyDevelopment from "./HpcLanguageLiteracyDevelopment";
import {
  fetchHpcSettingsAndStudents,
  getHpcLanguageLiteracyAssessment,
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
      new URLSearchParams(
        "academicYear=2026-2027&studentName=Ravi%20Kumar%20Patil"
      ),
    ],
  };
});

const adminUser = {
  status:
    "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764",
};

describe("Language and Literacy Development assessment", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    localStorage.setItem(
      "classDiv",
      JSON.stringify({ "Class I": { A: true } })
    );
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

  it("loads page 10/11 section and three rubric competencies", async () => {
    render(<HpcLanguageLiteracyDevelopment user={adminUser} />);
    expect(
      await screen.findByText("क्षेत्र क्र. 4 – भाषा आणि साक्षरता विकास")
    ).toBeTruthy();
    expect(screen.getByText("ज्ञानजागृती")).toBeTruthy();
    expect(screen.getByText("संवेदनशीलता")).toBeTruthy();
    expect(screen.getByText("सर्जनशीलता")).toBeTruthy();
    expect(screen.getAllByText("शिक्षक अभिप्राय").length).toBeGreaterThan(0);
  });

  it("saves language, rubric level and teacher feedback per session", async () => {
    render(<HpcLanguageLiteracyDevelopment user={adminUser} />);
    await screen.findByText("क्षेत्र क्र. 4 – भाषा आणि साक्षरता विकास");

    fireEvent.change(screen.getByLabelText("भाषा"), {
      target: { value: "Marathi" },
    });
    fireEvent.change(
      screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"),
      { target: { value: "अक्षर ओळख आणि शब्द जुळवणी" } }
    );
    fireEvent.change(screen.getByLabelText("शिक्षक अभिप्राय"), {
      target: { value: "विद्यार्थी अक्षर ओळखीत प्रगती करत आहे." },
    });
    fireEvent.click(screen.getAllByRole("radio")[0]);
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(await screen.findByRole("status")).toBeTruthy();
    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      const assessment =
        getHpcLanguageLiteracyAssessment(record, "Session 1");
      expect(assessment.language).toBe("Marathi");
      expect(assessment.activities).toBe("अक्षर ओळख आणि शब्द जुळवणी");
      expect(assessment.teacherFeedback).toContain("प्रगती");
      expect(assessment.rubric.knowledgeAwareness).toBe("सिद्ध");
    });
  });

  it("keeps Session 2 language literacy data separate", async () => {
    render(<HpcLanguageLiteracyDevelopment user={adminUser} />);
    await screen.findByText("क्षेत्र क्र. 4 – भाषा आणि साक्षरता विकास");
    fireEvent.click(screen.getByRole("button", { name: "सत्र २" }));
    await waitFor(() => {
      expect(
        screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम")
      ).toBeTruthy();
    });
    fireEvent.change(
      screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"),
      { target: { value: "दुसऱ्या सत्रातील शब्द कृती" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      expect(
        getHpcLanguageLiteracyAssessment(record, "Session 1") || null
      ).toBeNull();
      expect(
        getHpcLanguageLiteracyAssessment(record, "Session 2").activities
      ).toBe("दुसऱ्या सत्रातील शब्द कृती");
    });
  });
});
