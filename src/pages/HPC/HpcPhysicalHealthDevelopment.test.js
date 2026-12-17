import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcPhysicalHealthDevelopment from "./HpcPhysicalHealthDevelopment";
import HpcDevelopmentAreaAssessment from "./HpcDevelopmentAreaAssessment";
import {
  getHpcDevelopmentAreaAssessment,
  getHpcPhysicalHealthAssessment,
  getHpcRecords,
  fetchHpcSettingsAndStudents,
  saveHpcPhysicalHealthAssessment,
  createInitialHpcProfileRecord,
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

describe("Physical and Health Development assessment", () => {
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

  it("loads page 4 and 5 sections for the selected academic session", async () => {
    render(<HpcPhysicalHealthDevelopment user={adminUser} />);
    expect(await screen.findByText("क्षेत्र क्र. 1 – शारीरिक आणि आरोग्य विकास")).toBeTruthy();
    expect(screen.getByText("ज्ञानजागृती")).toBeTruthy();
    expect(screen.getByText("स्वयंमूल्यांकन")).toBeTruthy();
    expect(screen.getByText("सहाध्यायी मूल्यांकन")).toBeTruthy();
    expect(screen.getByText("पालकांचे निरीक्षण")).toBeTruthy();
  });

  it("saves session-specific rubric, assessment and teacher/parent selections", async () => {
    render(<HpcPhysicalHealthDevelopment user={adminUser} />);
    await screen.findByText("क्षेत्र क्र. 1 – शारीरिक आणि आरोग्य विकास");

    fireEvent.change(screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"), {
      target: { value: "स्वच्छता आणि निरोगी सवयींची कृती" },
    });
    fireEvent.change(screen.getByLabelText("मूल्यमापनाचे प्रश्न"), {
      target: { value: "आरोग्यासाठी काय करावे?" },
    });
    const knowledgeCheckboxes = screen.getAllByRole("checkbox");
    fireEvent.click(knowledgeCheckboxes[0]);
    fireEvent.click(screen.getByLabelText("शिक्षक"));
    fireEvent.click(screen.getByLabelText("पुस्तके / मासिके"));

    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));
    expect(await screen.findByRole("status")).toBeTruthy();

    await waitFor(() => {
      const records = getHpcRecords("school-1", "2026-2027");
      expect(records).toHaveLength(1);
      const assessment = getHpcPhysicalHealthAssessment(records[0], "Session 1");
      expect(assessment.activities).toBe("स्वच्छता आणि निरोगी सवयींची कृती");
      expect(assessment.questions).toBe("आरोग्यासाठी काय करावे?");
      expect(assessment.teacherAssessment).toContain("teacher");
      expect(assessment.parentObservation).toContain("books");
    });
  });

  it("keeps Session 2 data separate from Session 1", async () => {
    render(<HpcPhysicalHealthDevelopment user={adminUser} />);
    await screen.findByText("क्षेत्र क्र. 1 – शारीरिक आणि आरोग्य विकास");
    fireEvent.click(screen.getByRole("button", { name: "Session 2" }));
    await waitFor(() => {
      expect(
        screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम")
      ).toBeTruthy();
    });
    fireEvent.change(screen.getByLabelText("मूल्यमापनासाठी केलेली कृती / उपक्रम"), {
      target: { value: "दुसरे सत्र सत्रातील कृती" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      const session1 = getHpcPhysicalHealthAssessment(record, "Session 1");
      const session2 = getHpcPhysicalHealthAssessment(record, "Session 2");
      expect(session1 || null).toBeNull();
      expect(session2.activities).toBe("दुसरे सत्र सत्रातील कृती");
    });
  });

  it("opens Development Area Assessment completely empty even when Physical Health is already filled", async () => {
    const baseRecord = createInitialHpcProfileRecord({
      udiseNumber: "school-1",
      student: { id: "student-1" },
      studentKey: "student-1",
      studentName: "Ravi Kumar Patil",
      academicYear: "2026-2027",
      className: "Class I",
      division: "A",
      stageId: "foundational",
    });
    saveHpcPhysicalHealthAssessment("school-1", baseRecord, "Session 1", {
      objectives: "Physical objective already saved",
      competencies: "Physical competency already saved",
      activities: "Running",
    });

    const { unmount } = render(
      <HpcPhysicalHealthDevelopment user={adminUser} />
    );
    await screen.findByText("क्षेत्र क्र. 1 – शारीरिक आणि आरोग्य विकास");
    expect(screen.getByDisplayValue("Physical objective already saved")).toBeTruthy();
    unmount();

    render(<HpcDevelopmentAreaAssessment user={adminUser} />);
    await screen.findAllByText("प्रमुख कामगिरी वर्णन विधाने");

    expect(screen.queryByDisplayValue("Physical objective already saved")).toBeNull();
    expect(screen.getByText("जाणीवजागृती")).toBeTruthy();
    expect(screen.getByText("संवेदनशीलता")).toBeTruthy();
    expect(screen.getByText("सर्जनशीलता")).toBeTruthy();
    expect(screen.getByText("क्षेत्र 1 : शारीरिक विकास")).toBeTruthy();
    expect(screen.getByText("क्षेत्र 5.1 : सकारात्मक अध्ययन सवयी")).toBeTruthy();

    expect(
      screen.getByLabelText("क्षेत्र 1 : शारीरिक विकास").value
    ).toBe("");
    expect(
      screen.getByLabelText("क्षेत्र 5.1 : सकारात्मक अध्ययन सवयी").value
    ).toBe("");
    screen
      .getAllByRole("checkbox")
      .forEach((box) => expect(box.checked).toBe(false));

    const awarenessBoxes = screen.getByRole("group", {
      name: "जाणीवजागृती level",
    });
    fireEvent.click(awarenessBoxes.querySelectorAll("input[type='checkbox']")[1]);
    fireEvent.change(screen.getByLabelText("क्षेत्र 1 : शारीरिक विकास"), {
      target: { value: "मैदानी खेळात सक्रिय सहभाग घेते." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save & Continue" }));

    await waitFor(() => {
      const updated = getHpcRecords("school-1", "2026-2027")[0];
      const savedDev = getHpcDevelopmentAreaAssessment(updated);
      expect(savedDev.levels.awareness).toBe("पर्वत");
      expect(savedDev.remarks.physicalDevelopment).toBe(
        "मैदानी खेळात सक्रिय सहभाग घेते."
      );
      expect(updated.sectionStatuses.developmentAreaAssessment).toBe("Completed");
    });
  });
});
