import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcCognitiveDevelopment from "./HpcCognitiveDevelopment";
import {
  fetchHpcSettingsAndStudents,
  getHpcCognitiveDevelopmentAssessment,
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

describe("Cognitive Development assessment", () => {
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

  it("loads page 8/9 cognitive section and teacher feedback", async () => {
    render(<HpcCognitiveDevelopment user={adminUser} />);
    expect(await screen.findByText("क्षेत्र क्र. 3 – बोधात्मक विकास")).toBeTruthy();
    expect(screen.getByText("ज्ञानजागृती")).toBeTruthy();
    expect(screen.getAllByText("शिक्षक अभिप्राय").length).toBeGreaterThan(0);
    expect(screen.getByText("स्वयंमूल्यांकन")).toBeTruthy();
    expect(screen.getByText("सहाध्यायी मूल्यांकन")).toBeTruthy();
  });

  it("saves one rubric level and separate teacher feedback", async () => {
    render(<HpcCognitiveDevelopment user={adminUser} />);
    await screen.findByText("क्षेत्र क्र. 3 – बोधात्मक विकास");

    const knowledgeRadios = screen.getAllByRole("radio");
    fireEvent.click(knowledgeRadios[0]);
    fireEvent.change(screen.getByLabelText("शिक्षक अभिप्राय"), {
      target: { value: "विद्यार्थी निरीक्षणातून योग्य निष्कर्ष लावत आहे." },
    });
    fireEvent.change(
      screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"),
      { target: { value: "वस्तूंचे वर्गीकरण करण्याची कृती" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(await screen.findByRole("status")).toBeTruthy();
    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      const assessment =
        getHpcCognitiveDevelopmentAssessment(record, "Session 1");
      expect(assessment.activities).toBe("वस्तूंचे वर्गीकरण करण्याची कृती");
      expect(assessment.teacherFeedback).toContain("योग्य निष्कर्ष");
      expect(assessment.rubric.knowledgeAwareness).toBe("सिद्ध");
    });
  });

  it("keeps cognitive data separate for Session 2", async () => {
    render(<HpcCognitiveDevelopment user={adminUser} />);
    await screen.findByText("क्षेत्र क्र. 3 – बोधात्मक विकास");
    fireEvent.click(screen.getByRole("button", { name: "सत्र २" }));
    await waitFor(() => {
      expect(
        screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम")
      ).toBeTruthy();
    });
    fireEvent.change(
      screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"),
      { target: { value: "दुसऱ्या सत्राची बोधक कृती" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      expect(
        getHpcCognitiveDevelopmentAssessment(record, "Session 1") || null
      ).toBeNull();
      expect(
        getHpcCognitiveDevelopmentAssessment(record, "Session 2").activities
      ).toBe("दुसऱ्या सत्राची बोधक कृती");
    });
  });
});
