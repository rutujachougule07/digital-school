import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcStudentProfilePlaceholder from "./HpcStudentProfilePlaceholder";
import { fetchHpcSettingsAndStudents, getHpcRecords } from "./hpcService";

jest.mock("./hpcService", () => {
  const actual = jest.requireActual("./hpcService");
  return {
    ...actual,
    fetchHpcSettingsAndStudents: jest.fn(),
  };
});

const mockNavigate = jest.fn();
let mockRouteParams = {
  stageId: "foundational",
  classNumber: "1",
  studentKey: "student-1",
};
jest.mock("react-router-dom", () => {
  const actual = jest.requireActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => mockRouteParams,
    useSearchParams: () => [
      new URLSearchParams(
        mockRouteParams.classNumber === "2"
          ? "academicYear=2026-2027&studentName=Sneha%20Deshmukh"
          : "academicYear=2026-2027&studentName=Ravi%20Kumar%20Patil"
      ),
    ],
  };
});

const adminUser = {
  status:
    "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764",
};

describe("individual student HPC profile", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    localStorage.setItem(
      "classDiv",
      JSON.stringify({ "Class I": { A: true }, "Class II": { B: true } })
    );
    mockRouteParams = {
      stageId: "foundational",
      classNumber: "1",
      studentKey: "student-1",
    };
    mockNavigate.mockClear();
    fetchHpcSettingsAndStudents.mockResolvedValue({
      defaultSettings: { defaultYear: "2026-2027" },
      students: [
        {
          id: "student-1",
          rollNo: "1",
          admissionNo: "ADM-001",
          division: "A",
          stdName: "Ravi",
          stdFather: "Kumar",
          stdSurname: "Patil",
          currentClass: "Class I",
          educationalYear: "2026-2027",
        },
        {
          id: "student-2",
          rollNo: "2",
          admissionNo: "ADM-002",
          division: "B",
          stdName: "Sneha",
          stdSurname: "Deshmukh",
          currentClass: "Class II",
          educationalYear: "2026-2027",
        },
      ],
    });
  });

  it("loads real student profile details and starts one year-scoped HPC record", async () => {
    render(<HpcStudentProfilePlaceholder user={adminUser} />);

    expect(await screen.findByText("Ravi Kumar Patil")).toBeTruthy();
    expect(
      screen.getByText((content) => content.includes("ADM-001"))
    ).toBeTruthy();
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByText("Class I · A")).toBeTruthy();
    expect(screen.getByText("2026-2027")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Start Assessment" }));
    expect(mockNavigate).toHaveBeenCalledWith(
      "/hpc-introduction/foundational/1/student-1?academicYear=2026-2027&studentName=Ravi%20Kumar%20Patil"
    );
  });

  it("shows an empty profile state for a missing student", async () => {
    fetchHpcSettingsAndStudents.mockResolvedValue({
      defaultSettings: { defaultYear: "2026-2027" },
      students: [],
    });
    render(<HpcStudentProfilePlaceholder user={adminUser} />);
    expect(await screen.findByText("Ravi Kumar Patil")).toBeTruthy();
  });

  it("back navigation preserves stage, class and academic year", async () => {
    render(<HpcStudentProfilePlaceholder user={adminUser} />);
    await screen.findByText("Ravi Kumar Patil");
    fireEvent.click(screen.getByRole("button", { name: "Back to Student List" }));
    expect(mockNavigate).toHaveBeenCalledWith(
      "/hpc-students/foundational/1?academicYear=2026-2027"
    );
  });

  it("opens Development Area Assessment section when clicked in Class 1", async () => {
    render(<HpcStudentProfilePlaceholder user={adminUser} />);
    await screen.findByText("Ravi Kumar Patil");
    fireEvent.click(screen.getByText("Development Area Assessment"));
    expect(mockNavigate).toHaveBeenCalledWith(
      "/hpc-development-assessment/foundational/1/student-1?academicYear=2026-2027&studentName=Ravi%20Kumar%20Patil"
    );
  });

  it("uses the exact same Class 1 HPC sections and routes for Class 2", async () => {
    mockRouteParams = {
      stageId: "foundational",
      classNumber: "2",
      studentKey: "student-2",
    };

    render(<HpcStudentProfilePlaceholder user={adminUser} />);

    expect(await screen.findByText("Sneha Deshmukh")).toBeTruthy();
    expect(screen.getByText("Class II · B")).toBeTruthy();
    expect(screen.getAllByText("13")).toHaveLength(2);
    expect(screen.getByText("Development Area Assessment")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Start Assessment" }));
    expect(mockNavigate).toHaveBeenCalledWith(
      "/hpc-introduction/foundational/2/student-2?academicYear=2026-2027&studentName=Sneha%20Deshmukh"
    );

    mockNavigate.mockClear();
    fireEvent.click(screen.getByText("Development Area Assessment"));
    expect(mockNavigate).toHaveBeenCalledWith(
      "/hpc-development-assessment/foundational/2/student-2?academicYear=2026-2027&studentName=Sneha%20Deshmukh"
    );

    mockNavigate.mockClear();
    fireEvent.click(screen.getByText("Academic Year Summary"));
    expect(mockNavigate).toHaveBeenCalledWith(
      "/hpc-academic-summary/foundational/2/student-2?academicYear=2026-2027&studentName=Sneha%20Deshmukh"
    );

    mockNavigate.mockClear();
    const viewCardButton = screen.getByRole("button", { name: "View HPC Card" });
    expect(viewCardButton.disabled).toBe(false);
    fireEvent.click(viewCardButton);
    expect(mockNavigate).toHaveBeenCalledWith(
      "/hpc-preview/foundational/2/student-2?academicYear=2026-2027&studentName=Sneha%20Deshmukh"
    );
  });
});
