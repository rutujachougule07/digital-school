import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcAcademicYearSummary from "./HpcAcademicYearSummary";
import HpcAnnualComprehensiveFeedback from "./HpcAnnualComprehensiveFeedback";
import HpcMyRecords from "./HpcMyRecords";
import {
  fetchHpcSettingsAndStudents,
  getHpcAcademicYearSummary,
  getHpcAnnualComprehensiveFeedback,
  getHpcMyRecords,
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

describe("Class 1 final HPC sections", () => {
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
          division: "A",
        },
      ],
    });
  });

  it("renders the annual summary categories and saves the three-level indicators", async () => {
    render(<HpcAcademicYearSummary user={adminUser} />);
    expect(await screen.findByText("शैक्षणिक वर्षाचा सारांश")).toBeTruthy();
    expect(screen.getByText("क्षेत्र १: शारीरिक विकास")).toBeTruthy();
    expect(screen.getByText("क्षेत्र ५.१: सकारात्मक अध्ययन सवयी")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("radio", {
        name: "क्षेत्र १: शारीरिक विकास Siddha",
      })
    );
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      expect(record).toBeTruthy();
      expect(
        getHpcAcademicYearSummary(record).rubric.physicalDevelopment
      ).toBe("सिद्ध");
    });
  });

  it("saves editable annual feedback and signature fields", async () => {
    render(<HpcAnnualComprehensiveFeedback user={adminUser} />);
    expect(await screen.findByText("वार्षिक सर्वांगीण अभिप्राय")).toBeTruthy();

    fireEvent.change(
      screen.getByLabelText("शिक्षकांचा अंतिम सर्वंकष वार्षिक अभिप्राय"),
      { target: { value: "विद्यार्थी सर्वांगीण विकास साधत आहे." } }
    );
    fireEvent.change(
      screen.getByLabelText("पुढील इयत्तेसाठी विद्यार्थ्यास मार्गदर्शन व शिफारस"),
      { target: { value: "नियमित वाचन आणि लेखनाचा सराव करा." } }
    );
    fireEvent.change(screen.getByLabelText("वर्गशिक्षकाची स्वाक्षरी"), {
      target: { value: "Class Teacher" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      const feedback = getHpcAnnualComprehensiveFeedback(record);
      expect(feedback.teacherFeedback).toContain("सर्वांगीण");
      expect(feedback.guidanceRecommendations).toContain("वाचन");
      expect(feedback.classTeacherSignature).toBe("Class Teacher");
    });
  });

  it("keeps first and second term student notes separate", async () => {
    render(<HpcMyRecords user={adminUser} />);
    expect(await screen.findByText("माझ्या नोंदी")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("माझ्या नोंदी प्रथम सत्र"), {
      target: { value: "प्रथम सत्रातील आठवण" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      expect(getHpcMyRecords(record, "Session 1").firstTermNotes).toBe(
        "प्रथम सत्रातील आठवण"
      );
      expect(getHpcMyRecords(record, "Session 2").secondTermNotes).toBe("");
    });

    fireEvent.click(screen.getByRole("button", { name: "द्वितीय सत्र" }));
    fireEvent.change(screen.getByLabelText("माझ्या नोंदी द्वितीय सत्र"), {
      target: { value: "द्वितीय सत्रातील आठवण" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecords("school-1", "2026-2027")[0];
      expect(getHpcMyRecords(record, "Session 1").firstTermNotes).toBe(
        "प्रथम सत्रातील आठवण"
      );
      expect(getHpcMyRecords(record, "Session 2").secondTermNotes).toBe(
        "द्वितीय सत्रातील आठवण"
      );
    });
  });
});
