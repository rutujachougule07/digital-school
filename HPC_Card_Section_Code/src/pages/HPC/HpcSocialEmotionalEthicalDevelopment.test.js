import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcSocialEmotionalEthicalDevelopment from "./HpcSocialEmotionalEthicalDevelopment";
import {
  fetchHpcSettingsAndStudents,
  getHpcRecords,
  getHpcSocialEmotionalEthicalAssessment,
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

describe("Social Emotional and Ethical Development assessment", () => {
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

  it("loads page 6/7 sections for Session 1", async () => {
    render(<HpcSocialEmotionalEthicalDevelopment user={adminUser} />);
    expect(
      await screen.findByText(
        "क्षेत्र क्र. 2 – सामाजिक, भावनिक आणि नैतिक विकास"
      )
    ).toBeTruthy();
    expect(screen.getByText("ज्ञानजागृती")).toBeTruthy();
    expect(screen.getByText("स्वयंमूल्यांकन")).toBeTruthy();
    expect(screen.getByText("सहाध्यायी मूल्यांकन")).toBeTruthy();
    expect(screen.getAllByText("पालकांचे निरीक्षण").length).toBeGreaterThan(0);
  });

  it("saves session-specific rubric and assessment selections", async () => {
    render(<HpcSocialEmotionalEthicalDevelopment user={adminUser} />);
    await screen.findByText(
      "क्षेत्र क्र. 2 – सामाजिक, भावनिक आणि नैतिक विकास"
    );

    fireEvent.change(
      screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"),
      { target: { value: "भावना आणि मित्रता यावर कृती" } }
    );
    fireEvent.change(screen.getByLabelText("मूल्यमापनाचे प्रश्न"), {
      target: { value: "मित्राला मदत कशी करावी?" },
    });
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    fireEvent.click(screen.getByLabelText("शिक्षक"));
    fireEvent.click(screen.getByLabelText("वृत्तपत्र"));
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(await screen.findByRole("status")).toBeTruthy();
    await waitFor(() => {
      const records = getHpcRecords("school-1", "2026-2027");
      expect(records).toHaveLength(1);
      const assessment = getHpcSocialEmotionalEthicalAssessment(
        records[0],
        "Session 1"
      );
      expect(assessment.activities).toBe("भावना आणि मित्रता यावर कृती");
      expect(assessment.questions).toBe("मित्राला मदत कशी करावी?");
      expect(assessment.teacherAssessment).toContain("teacher");
      expect(assessment.parentObservation).toContain("newspaper");
    });
  });

  it("keeps Session 2 separate from Session 1", async () => {
    render(<HpcSocialEmotionalEthicalDevelopment user={adminUser} />);
    await screen.findByText(
      "क्षेत्र क्र. 2 – सामाजिक, भावनिक आणि नैतिक विकास"
    );
    fireEvent.click(screen.getByRole("button", { name: "सत्र २" }));
    await waitFor(() => {
      expect(
        screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम")
      ).toBeTruthy();
    });
    fireEvent.change(
      screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"),
      { target: { value: "दुसऱ्या सत्राची कृती" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      const session1 =
        getHpcSocialEmotionalEthicalAssessment(record, "Session 1");
      const session2 =
        getHpcSocialEmotionalEthicalAssessment(record, "Session 2");
      expect(session1 || null).toBeNull();
      expect(session2.activities).toBe("दुसऱ्या सत्राची कृती");
    });
  });
});
