import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcCreativityCulturalDevelopment from "./HpcCreativityCulturalDevelopment";
import {
  fetchHpcSettingsAndStudents,
  getHpcCreativityCulturalAssessment,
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

describe("Creativity and Cultural Development assessment", () => {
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

  it("loads the three reference competency rows", async () => {
    render(<HpcCreativityCulturalDevelopment user={adminUser} />);
    expect(
      await screen.findByText(
        "क्षेत्र क्र. 5 – सर्जनशीलता आणि सांस्कृतिक विकास"
      )
    ).toBeTruthy();
    expect(screen.getByText("जाणिवाग्रहण")).toBeTruthy();
    expect(screen.getByText("संवेदनशीलता")).toBeTruthy();
    expect(screen.getByText("सर्जनशीलता")).toBeTruthy();
  });

  it("saves one level per competency and parent feedback", async () => {
    render(<HpcCreativityCulturalDevelopment user={adminUser} />);
    await screen.findByText(
      "क्षेत्र क्र. 5 – सर्जनशीलता आणि सांस्कृतिक विकास"
    );

    fireEvent.change(
      screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"),
      { target: { value: "मातीपासून वस्तू बनविण्याची कृती" } }
    );
    fireEvent.change(
      screen.getByLabelText("शिक्षक अभिप्राय"),
      { target: { value: "विद्यार्थी सर्जनशील कृती पूर्ण करतो." } }
    );
    fireEvent.change(
      screen.getByLabelText("पालकांचा अभिप्राय"),
      { target: { value: "घरात कला कृती नियमित करतो." } }
    );

    const firstRubricRadios = screen.getAllByRole("radio");
    fireEvent.click(firstRubricRadios[0]);
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(await screen.findByRole("status")).toBeTruthy();
    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      const assessment =
        getHpcCreativityCulturalAssessment(record, "Session 1");
      expect(assessment.activities).toBe("मातीपासून वस्तू बनविण्याची कृती");
      expect(assessment.teacherFeedback).toContain("सर्जनशील");
      expect(assessment.parentComment).toContain("कला कृती");
      expect(assessment.rubric.awareness).toBe("सिद्ध");
    });
  });

  it("keeps Session 2 data separate", async () => {
    render(<HpcCreativityCulturalDevelopment user={adminUser} />);
    await screen.findByText(
      "क्षेत्र क्र. 5 – सर्जनशीलता आणि सांस्कृतिक विकास"
    );
    fireEvent.click(screen.getByRole("button", { name: "सत्र २" }));
    await waitFor(() => {
      expect(
        screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम")
      ).toBeTruthy();
    });
    fireEvent.change(
      screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"),
      { target: { value: "दुसऱ्या सत्राची सांस्कृतिक कृती" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      expect(
        getHpcCreativityCulturalAssessment(record, "Session 1") || null
      ).toBeNull();
      expect(
        getHpcCreativityCulturalAssessment(record, "Session 2").activities
      ).toBe("दुसऱ्या सत्राची सांस्कृतिक कृती");
    });
  });
});
