import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcClassSelection from "./HpcClassSelection";
import HpcStudentList from "./HpcStudentList";
import { fetchHpcSettingsAndStudents, getHpcRecords } from "./hpcService";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => {
  const actual = jest.requireActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ stageId: "foundational", classNumber: "1" }),
    useSearchParams: () => [new URLSearchParams("academicYear=2026-2027")],
  };
});

jest.mock("./hpcService", () => {
  const actual = jest.requireActual("./hpcService");
  return {
    ...actual,
    fetchHpcSettingsAndStudents: jest.fn(),
  };
});

const adminUser = {
  status:
    "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764",
};

describe("HPC stage class selection", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    localStorage.setItem(
      "classDiv",
      JSON.stringify({
        "Class I": { A: true },
        "Class II": { A: true },
      })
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
        {
          id: "student-2",
          rollNo: "2",
          stdName: "Mina",
          stdFather: "",
          stdSurname: "Shah",
          currentClass: "Class II",
          educationalYear: "2026-2027",
        },
      ],
    });
  });

  it("shows Foundational Stage classes and navigates to the student list", async () => {
    render(<HpcClassSelection user={adminUser} />);
    expect(await screen.findByText("Foundational Stage")).toBeTruthy();
    expect(await screen.findAllByText("Class I")).toHaveLength(1);
    expect(await screen.findAllByText("Class II")).toHaveLength(1);

    fireEvent.click(
      screen.getAllByRole("button", { name: /View Students|Class I/i })[0]
    );
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(
        "/hpc-students/foundational/1?academicYear=2026-2027"
      );
    });
  });

  it("navigates to the Class 2 student list without using the Class 1 route", async () => {
    render(<HpcClassSelection user={adminUser} />);
    await screen.findByText("Foundational Stage");

    fireEvent.click(
      screen.getByRole("button", { name: /Class II/i })
    );
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(
        "/hpc-students/foundational/2?academicYear=2026-2027"
      );
    });
  });

  it("shows the class student list and HPC status", async () => {
    render(<HpcStudentList user={adminUser} />);
    expect(await screen.findByText("Ravi Kumar Patil")).toBeTruthy();
    expect(screen.getAllByText("Not Started").length).toBeGreaterThan(0);

    fireEvent.change(
      screen.getByLabelText("HPC status"),
      { target: { value: "Completed" } }
    );
    expect(
      screen.getByText("No students match the selected search or filter.")
    ).toBeTruthy();

    fireEvent.change(
      screen.getByLabelText("HPC status"),
      { target: { value: "All" } }
    );
    fireEvent.click(screen.getByRole("button", { name: /Open HPC/i }));
    expect(mockNavigate).toHaveBeenCalledWith(
      "/hpc-profile/foundational/1/student-1?academicYear=2026-2027&studentName=Ravi%20Kumar%20Patil"
    );
  });

  it("does not count records outside the selected academic year", async () => {
    localStorage.setItem(
      "digitalSchoolHPCRecords:school-1:2025-2026",
      JSON.stringify([
        {
          studentKey: "student-1",
          academicYear: "2025-2026",
        },
      ])
    );
    expect(getHpcRecords("school-1", "2026-2027")).toHaveLength(0);
  });
});
