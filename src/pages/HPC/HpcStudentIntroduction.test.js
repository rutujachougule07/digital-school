import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcStudentIntroduction from "./HpcStudentIntroduction";
import {
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcRecords,
  getHpcStudentIntroduction,
} from "./hpcService";

jest.mock("./hpcService", () => {
  const actual = jest.requireActual("./hpcService");
  return {
    ...actual,
    fetchHpcSettingsAndStudents: jest.fn(),
    fetchHpcSchoolInfo: jest.fn(),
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

describe("Student Introduction and General Information", () => {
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
          admissionNo: "ADM-001",
          division: "A",
          dob: "2018-06-15",
          gender: "male",
          stdName: "Ravi",
          stdFather: "Kumar",
          stdSurname: "Patil",
          stdMother: "Meena",
          fMobile: "9876543210",
          mMobile: "9876543211",
          birthPlace: "Pune",
          parentsOccupation: "Business",
          address: "Main Road",
          taluka: "Pune",
          district: "Pune",
          state: "Maharashtra",
          currentClass: "Class I",
          educationalYear: "2026-2027",
        },
      ],
    });
    fetchHpcSchoolInfo.mockResolvedValue({
      schoolName: "Digital School",
      address: "Education Road",
      taluka: "Pune",
      jilha: "Pune",
      state: "Maharashtra",
      schoolCode: "SC-001",
      udiseNumber: "school-1",
      medium: "Marathi",
      language: "Marathi",
    });
  });

  it("loads PDF-style student, school and family fields", async () => {
    render(<HpcStudentIntroduction user={adminUser} />);
    expect(await screen.findByText("विद्यार्थी परिचय व सामान्य माहिती")).toBeTruthy();
    expect(screen.getByDisplayValue("Ravi Kumar Patil")).toBeTruthy();
    expect(screen.getByDisplayValue("Digital School")).toBeTruthy();
    expect(screen.getByDisplayValue("Kumar")).toBeTruthy();
    expect(screen.getByDisplayValue("Meena")).toBeTruthy();
  });

  it("saves a draft without duplicating the student/year HPC record", async () => {
    render(<HpcStudentIntroduction user={adminUser} />);
    await screen.findByText("विद्यार्थी परिचय व सामान्य माहिती");
    fireEvent.change(screen.getByLabelText("वडिलांचे नाव"), {
      target: { value: "Kumar Singh" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(await screen.findByRole("status")).toBeTruthy();
    await waitFor(() => {
      const records = getHpcRecords("school-1", "2026-2027");
      expect(records).toHaveLength(1);
      expect(
        getHpcStudentIntroduction(records[0])?.fatherName
      ).toBe("Kumar Singh");
    });

    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));
    expect(getHpcRecords("school-1", "2026-2027")).toHaveLength(1);
  });

  it("save and continue completes the two linked profile sections", async () => {
    render(<HpcStudentIntroduction user={adminUser} />);
    await screen.findByText("विद्यार्थी परिचय व सामान्य माहिती");
    fireEvent.click(screen.getByRole("button", { name: "Save and Continue" }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringContaining("/hpc-profile/foundational/1/student-1")
      );
    });
    const record = getHpcRecords("school-1", "2026-2027")[0];
    expect(record.sectionStatuses.studentIntroduction).toBe("Completed");
    expect(record.sectionStatuses.generalInformation).toBe("Completed");
  });
});
