import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcDashboard from "./HpcDashboard";
import {
  fetchHpcSettingsAndStudents,
} from "./hpcService";

jest.mock("./hpcService", () => {
  const actual = jest.requireActual("./hpcService");
  return {
    ...actual,
    fetchHpcSettingsAndStudents: jest.fn(),
  };
});

const mockHpcNavigate = jest.fn();
jest.mock("react-router-dom", () => {
  const actual = jest.requireActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockHpcNavigate,
  };
});

const adminUser = {
  status:
    "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764",
};

describe("HPC main dashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    localStorage.setItem(
      "classDiv",
      JSON.stringify({
        "Class I": { A: true },
        "Class III": { A: true },
        "Class VI": { A: true },
      })
    );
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
          currentClass: "Class VI",
          educationalYear: "2026-2027",
        },
        {
          id: "student-3",
          rollNo: "3",
          stdName: "Anil",
          stdFather: "",
          stdSurname: "More",
          currentClass: "Class I",
          educationalYear: "2025-2026",
        },
      ],
    });
  });

  it("loads the active year, stages, and class navigation without overview/progress cards", async () => {
    render(<HpcDashboard user={adminUser} />);

    expect(
      await screen.findByText("समग्र प्रगतिपत्रक (HPC)")
    ).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByLabelText("Academic Year").value).toBe("2026-2027");
    });

    await waitFor(() => {
      expect(screen.getAllByText("1 students").length).toBeGreaterThanOrEqual(2);
    });
    expect(screen.getByText("1st - 2nd")).toBeTruthy();
    expect(screen.getByText("3rd - 6th")).toBeTruthy();
    expect(screen.getByText("7th - 10th")).toBeTruthy();
    expect(screen.queryByText("Middle Stage")).toBeNull();
    expect(screen.queryByText("Progress summary")).toBeNull();
    expect(screen.queryByText("HPC progress")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Foundational Stage/i }));
    expect(mockHpcNavigate).toHaveBeenCalledWith(
      "/hpc-classes/foundational?academicYear=2026-2027"
    );
  });

  it("reports legacy records that need manual class verification", async () => {
    localStorage.setItem(
      "digitalSchoolHPCRecords:school-1:2026-2027",
      JSON.stringify([
        {
          studentKey: "legacy-student",
          academicYear: "2026-2027",
        },
      ])
    );

    render(<HpcDashboard user={adminUser} />);
    const verificationSummary = await screen.findByText(
      /1 saved HPC record needs manual verification/
    );
    fireEvent.click(verificationSummary);
    expect(screen.getByRole("listitem").textContent).toContain(
      "legacy-student"
    );
  });

  it("shows zero stage student counts when no student records exist for an academic year", async () => {
    fetchHpcSettingsAndStudents.mockResolvedValue({
      defaultSettings: { defaultYear: "2026-2027" },
      students: [],
    });
    render(<HpcDashboard user={adminUser} />);

    await screen.findByText("समग्र प्रगतिपत्रक (HPC)");
    await waitFor(() => {
      expect(screen.getAllByText("0 students").length).toBe(3);
    });
    expect(screen.queryByText("Progress summary")).toBeNull();
    expect(screen.queryByText("HPC progress")).toBeNull();
  });
});
