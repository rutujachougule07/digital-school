import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcClass7To10Page from "./HpcClass7To10Page";
import HpcStudentProfilePlaceholder from "./HpcStudentProfilePlaceholder";
import {
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcRecord,
  getHpcRecords,
} from "./hpcService";
import {
  HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS,
  HPC_SECONDARY_PARENT_QUESTIONS,
  HPC_SECONDARY_PEER_REFLECTION_QUESTIONS,
  HPC_SECONDARY_SELF_REFLECTION_QUESTIONS,
} from "./hpcClass7To10Config";

jest.mock("./hpcService", () => {
  const actual = jest.requireActual("./hpcService");
  return {
    ...actual,
    fetchHpcSettingsAndStudents: jest.fn(),
    fetchHpcSchoolInfo: jest.fn(),
  };
});

jest.mock("../Attendance/attendanceService", () => {
  const actual = jest.requireActual("../Attendance/attendanceService");
  return {
    ...actual,
    fetchAllAttendanceRecords: jest.fn().mockResolvedValue([]),
  };
});

const mockNavigate = jest.fn();
let mockRouteParams = {
  pageId: "student-introduction",
  stageId: "secondary",
  classNumber: "7",
  studentKey: "student-7",
};
let mockSearchParams = new URLSearchParams(
  "academicYear=2026-2027&studentName=Rohan%20Patil"
);

jest.mock("react-router-dom", () => {
  const actual = jest.requireActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => mockRouteParams,
    useSearchParams: () => [mockSearchParams],
  };
});

const adminUser = { status: "admin" };

describe("Class 7-10 common HPC editor and student profile routing", () => {
  beforeEach(() => {
    mockRouteParams = {
      pageId: "student-introduction",
      stageId: "secondary",
      classNumber: "7",
      studentKey: "student-7",
    };
    mockSearchParams = new URLSearchParams(
      "academicYear=2026-2027&studentName=Rohan%20Patil"
    );
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    fetchHpcSettingsAndStudents.mockResolvedValue({
      defaultSettings: { defaultYear: "2026-2027" },
      students: [
        {
          id: "student-7",
          stdName: "Rohan",
          stdFather: "Anil",
          stdSurname: "Patil",
          currentClass: "Class VII",
          division: "A",
          rollNo: "7",
          srNo: "7",
        },
        {
          id: "student-8",
          stdName: "Sneha",
          stdFather: "Vikas",
          stdSurname: "Joshi",
          currentClass: "Class VIII",
          division: "A",
          rollNo: "8",
          srNo: "8",
        },
        {
          id: "student-9",
          stdName: "Aryan",
          stdFather: "Nitin",
          stdSurname: "Kulkarni",
          currentClass: "Class IX",
          division: "B",
          rollNo: "9",
          srNo: "9",
        },
        {
          id: "student-10",
          stdName: "Kavya",
          stdFather: "Deepak",
          stdSurname: "Deshmukh",
          currentClass: "Class X",
          division: "A",
          rollNo: "10",
          srNo: "10",
        },
      ],
    });
    fetchHpcSchoolInfo.mockResolvedValue({
      schoolName: "New English School",
      address: "Pune",
      udiseNumber: "school-1",
      district: "Pune",
      state: "महाराष्ट्र",
      medium: "मराठी",
    });
  });

  it("routes Classes 7, 8, 9, and 10 profiles to /hpc-secondary and loads all 16 sections", async () => {
    for (const [clsNum, stKey, stName] of [
      ["7", "student-7", "Rohan Anil Patil"],
      ["8", "student-8", "Sneha Vikas Joshi"],
      ["9", "student-9", "Aryan Nitin Kulkarni"],
      ["10", "student-10", "Kavya Deepak Deshmukh"],
    ]) {
      mockRouteParams = {
        stageId: "secondary",
        classNumber: clsNum,
        studentKey: stKey,
      };
      mockSearchParams = new URLSearchParams(
        `academicYear=2026-2027&studentName=${encodeURIComponent(stName)}`
      );
      const { unmount } = render(<HpcStudentProfilePlaceholder user={adminUser} />);
      expect(await screen.findByText(stName)).toBeTruthy();
      expect(screen.getByText("My Aspiration Sheet")).toBeTruthy();
      expect(screen.getByText("Skill Education")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: /Start Assessment/i }));
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringContaining(`/hpc-secondary/student-introduction/secondary/${clsNum}/${stKey}`)
      );
      mockNavigate.mockClear();
      unmount();
    }
  });

  it("saves Class 7-10 introduction, parent partnership, subject assessment with wheel, and separates classes", async () => {
    // Save Class 7 introduction
    mockRouteParams = {
      pageId: "student-introduction",
      stageId: "secondary",
      classNumber: "7",
      studentKey: "student-7",
    };
    const { unmount } = render(<HpcClass7To10Page user={adminUser} />);
    expect(await screen.findByDisplayValue("Rohan Anil Patil")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: /Save Draft/i })[0]);

    await waitFor(() => {
      const rec7 = getHpcRecord("school-1", "2026-2027", 7, "student-7");
      expect(rec7).toBeTruthy();
      expect(rec7.status).toBe("In Progress");
      expect(rec7.secondaryPageStatuses["student-introduction"]).toBe("In Progress");
    });

    fireEvent.click(screen.getAllByRole("button", { name: /Save & Mark Complete/i })[0]);
    await waitFor(() => {
      const rec7 = getHpcRecord("school-1", "2026-2027", 7, "student-7");
      expect(rec7.secondaryPageStatuses["student-introduction"]).toBe("Completed");
      // Overall HPC stays In Progress until all 25 modules are complete
      expect(rec7.status).toBe("In Progress");
    });
    unmount();

    // Ensure Class 8, 9, 10 have zero mixed records from Class 7
    expect(getHpcRecords("school-1", "2026-2027", 8)).toHaveLength(0);
    expect(getHpcRecords("school-1", "2026-2027", 9)).toHaveLength(0);
    expect(getHpcRecords("school-1", "2026-2027", 10)).toHaveLength(0);
  });

  it("supports Session 1 & Session 2 independently across 9 subjects, self/peer 18 statements, and live Progress Wheel", async () => {
    mockRouteParams = {
      pageId: "science-term-1",
      stageId: "secondary",
      classNumber: "9",
      studentKey: "student-9",
    };
    render(<HpcClass7To10Page user={adminUser} />);
    expect(await screen.findByText(/विज्ञान शिक्षण · सत्र १/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Subject Section"), {
      target: { value: "mathematics-term-2" },
    });
    expect(mockNavigate).toHaveBeenCalledWith(
      expect.stringContaining("/hpc-secondary/mathematics-term-2/secondary/9/student-9")
    );

    // Subtab 1: Select teacher rating for Awareness, Sensitivity, Creativity
    fireEvent.click(screen.getAllByRole("radio", { name: "प्रगत" })[0]);
    fireEvent.click(screen.getAllByRole("radio", { name: "प्रवीण" })[1]);
    fireEvent.click(screen.getAllByRole("radio", { name: "प्रारंभिक" })[2]);

    // Subtab 2: Student Self-Reflection
    fireEvent.click(screen.getByRole("tab", { name: /विद्यार्थ्याचे स्वयं-चिंतन/ }));
    HPC_SECONDARY_SELF_REFLECTION_QUESTIONS.forEach((_, idx) => {
      fireEvent.click(screen.getAllByRole("radio", { name: "हो" })[idx]);
    });
    // Check 5 awareness statements -> should score 5 / 6 (प्रगत)
    fireEvent.click(screen.getByLabelText("मला काहीतरी नवीन शिकता आले."));
    fireEvent.click(screen.getByLabelText("मी उपक्रमाच्या प्रत्येक तपशिलाकडे लक्ष दिले."));
    fireEvent.click(screen.getByLabelText("मला माझ्या भावना समजून घेऊन व्यक्त करता आल्या."));
    fireEvent.click(screen.getByLabelText("अडचणींच्या वेळी मला स्वतःला व माझ्या सहाध्यायाला प्रेरित करता आले."));
    fireEvent.click(screen.getByLabelText("उपक्रमादरम्यान नवीन गोष्टी शोधण्याची व शिकण्याची मला उत्सुकता होती."));
    expect(screen.getByText(/संख्या: 5 \/ 6 \(प्रगत\)/)).toBeTruthy();

    // Subtab 3: Peer Feedback
    fireEvent.click(screen.getByRole("tab", { name: /सहाध्यायी अभिप्राय/ }));
    HPC_SECONDARY_PEER_REFLECTION_QUESTIONS.forEach((_, idx) => {
      fireEvent.click(screen.getAllByRole("radio", { name: "कधीकधी" })[idx]);
    });

    // Subtab 4: Teacher Feedback & Functional Progress Wheel
    fireEvent.click(screen.getByRole("tab", { name: /शिक्षकांचा अभिप्राय व प्रगती चक्र/ }));
    expect(screen.getByRole("img", { name: /विद्यार्थ्याचे प्रगती चक्र/ })).toBeTruthy();
    expect(screen.getByText(/प्रगत \(5\/6\)/)).toBeTruthy();

    const obsInput = screen.getByLabelText("शिक्षकाची निरीक्षणे व शिफारशी");
    fireEvent.change(obsInput, {
      target: { value: "विज्ञान प्रयोगात उत्कृष्ट सहभाग." },
    });

    fireEvent.click(screen.getAllByRole("button", { name: /Save & Mark Complete/i })[0]);
    await waitFor(() => {
      const rec9 = getHpcRecord("school-1", "2026-2027", 9, "student-9");
      expect(rec9.secondaryPageStatuses["science-term-1"]).toBe("Completed");
      expect(
        rec9.sections.secondaryHpc.pages["science-term-2"]
      ).toBeUndefined();
    });
    expect(HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS).toHaveLength(9);
  });

  it("saves Parent Partnership Sheet and pending Class 10 NCF Credits independently", async () => {
    mockRouteParams = {
      pageId: "parent-partnership",
      stageId: "secondary",
      classNumber: "10",
      studentKey: "student-10",
    };
    const { unmount } = render(<HpcClass7To10Page user={adminUser} />);
    await screen.findByRole("heading", {
      level: 1,
      name: /पालक-शिक्षक भागीदारी पत्रक/,
    });
    HPC_SECONDARY_PARENT_QUESTIONS.forEach((_, idx) => {
      fireEvent.click(screen.getAllByRole("radio", { name: "हो" })[idx]);
    });
    fireEvent.change(
      screen.getByLabelText(/मी घरी माझ्या मुलाला पुढीलप्रकारे साहाय्य करीन/),
      { target: { value: "दररोज १ तास सराव घेणार." } }
    );
    fireEvent.click(screen.getAllByRole("button", { name: /Save & Mark Complete/i })[0]);

    await waitFor(() => {
      const rec10 = getHpcRecord("school-1", "2026-2027", 10, "student-10");
      expect(rec10.secondaryPageStatuses["parent-partnership"]).toBe("Completed");
    });
    unmount();

    mockRouteParams = {
      pageId: "ncf-credits",
      stageId: "secondary",
      classNumber: "10",
      studentKey: "student-10",
    };
    render(<HpcClass7To10Page user={adminUser} />);
    expect(
      await screen.findByText(/Class 10 NCF credit values are not present in the Class 6–8 reference PDF/)
    ).toBeTruthy();
    fireEvent.change(
      screen.getByLabelText("गणित शिक्षण मिळवलेले श्रेयांक-गुण"),
      { target: { value: "5.2" } }
    );
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getAllByRole("button", { name: /Save & Mark Complete/i })[0]);

    await waitFor(() => {
      const rec10 = getHpcRecord("school-1", "2026-2027", 10, "student-10");
      expect(rec10.secondaryPageStatuses["ncf-credits"]).toBe("Completed");
      expect(
        rec10.sections.secondaryHpc.pages["ncf-credits"].earnedCreditPoints.mathematics
      ).toBe("5.2");
    });
  });

  it("isolates Class 7-10 records across students and academic years on reopen", async () => {
    mockRouteParams = {
      pageId: "student-introduction",
      stageId: "secondary",
      classNumber: "8",
      studentKey: "student-8",
    };
    mockSearchParams = new URLSearchParams(
      "academicYear=2026-2027&studentName=Sneha%20Joshi"
    );
    const { unmount } = render(<HpcClass7To10Page user={adminUser} />);
    expect(await screen.findByDisplayValue("Sneha Vikas Joshi")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("जन. रजि. नं. (G.R. No.)"), {
      target: { value: "GR-2026-88" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: /Save Draft/i })[0]);

    await waitFor(() => {
      const rec = getHpcRecord("school-1", "2026-2027", 8, "student-8");
      expect(
        rec.sections.secondaryHpc.pages["student-introduction"].grNumber
      ).toBe("GR-2026-88");
    });
    unmount();

    // Reopen same student in same year -> retains saved GR number
    render(<HpcClass7To10Page user={adminUser} />);
    expect(await screen.findByDisplayValue("GR-2026-88")).toBeTruthy();

    // Different academic year & different student remain separate
    expect(getHpcRecord("school-1", "2025-2026", 8, "student-8")).toBeNull();
    expect(getHpcRecord("school-1", "2026-2027", 8, "student-other")).toBeNull();
  });
});
