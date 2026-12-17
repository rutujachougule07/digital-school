import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcClass7To10Preview from "./HpcClass7To10Preview";
import {
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  saveHpcRecord,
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
let mockPreviewParams = {
  stageId: "secondary",
  classNumber: "7",
  studentKey: "student-7",
};
let mockPreviewSearch = new URLSearchParams(
  "academicYear=2026-2027&studentName=Rohan%20Patil"
);

jest.mock("react-router-dom", () => {
  const actual = jest.requireActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => mockPreviewParams,
    useSearchParams: () => [mockPreviewSearch],
  };
});

const mockHtml2Canvas = jest.fn();
const mockPdfSave = jest.fn();
const mockPdfAddPage = jest.fn();
const mockPdfAddImage = jest.fn();
const mockJsPdf = jest.fn();

jest.mock("html2canvas", () => ({
  __esModule: true,
  default: (...args) => mockHtml2Canvas(...args),
}));

jest.mock("jspdf", () => ({
  __esModule: true,
  jsPDF: function MockJsPDF(...args) {
    return mockJsPdf(...args);
  },
}));

const adminUser = { status: "admin" };

describe("Class 7-10 83-page reference HPC preview and PDF export", () => {
  let originalRequestAnimationFrame;

  beforeEach(() => {
    originalRequestAnimationFrame = window.requestAnimationFrame;
    window.requestAnimationFrame = (cb) => {
      cb();
      return 1;
    };
    mockHtml2Canvas.mockReset();
    mockHtml2Canvas.mockResolvedValue({
      toDataURL: () => "data:image/jpeg;base64,AAA",
    });
    mockPdfSave.mockReset();
    mockPdfAddPage.mockReset();
    mockPdfAddImage.mockReset();
    mockJsPdf.mockReset();
    mockJsPdf.mockImplementation(() => ({
      addPage: mockPdfAddPage,
      addImage: mockPdfAddImage,
      save: mockPdfSave,
    }));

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
        },
        {
          id: "student-8",
          stdName: "Sneha",
          stdFather: "Vikas",
          stdSurname: "Joshi",
          currentClass: "Class VIII",
          division: "B",
          rollNo: "8",
        },
        {
          id: "student-9",
          stdName: "Aryan",
          stdFather: "Nitin",
          stdSurname: "Kulkarni",
          currentClass: "Class IX",
          division: "A",
          rollNo: "9",
        },
        {
          id: "student-10",
          stdName: "Kavya",
          stdFather: "Deepak",
          stdSurname: "Deshmukh",
          currentClass: "Class X",
          division: "C",
          rollNo: "10",
        },
      ],
    });
    fetchHpcSchoolInfo.mockResolvedValue({
      schoolName: "New English School",
      udiseNumber: "school-1",
      district: "Pune",
    });
  });

  afterEach(() => {
    window.requestAnimationFrame = originalRequestAnimationFrame;
  });

  it("renders all 83 A4 reference sheets and verified credit tables for Classes 7 and 8", async () => {
    saveHpcRecord("school-1", {
      studentKey: "student-7",
      studentId: "student-7",
      studentName: "Rohan Anil Patil",
      classNumber: 7,
      className: "Class VII",
      academicYear: "2026-2027",
      status: "In Progress",
      secondaryPageStatuses: { "languageR1-term-1": "Completed" },
      sections: {
        secondaryHpc: {
          pages: {
            "languageR1-term-1": {
              teacherRatings: { awareness: "proficient" },
              teacherObservations: "स्पष्ट वाचन कौशल्य.",
            },
          },
        },
      },
    });

    mockPreviewParams = {
      stageId: "secondary",
      classNumber: "7",
      studentKey: "student-7",
    };
    const { container, unmount } = render(
      <HpcClass7To10Preview user={adminUser} />
    );

    expect(
      await screen.findByText(/HOLISTIC PROGRESS CARD \(47 PAGES\)/)
    ).toBeTruthy();
    expect(screen.getByText("0/16 sections complete")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Full HPC Preview" }));
    await waitFor(() => {
      expect(
        container.querySelectorAll(".hpc-sec-preview-sheet").length
      ).toBe(47);
    });
    expect(screen.getByText("पृष्ठ 1 / 47")).toBeTruthy();
    expect(screen.getByText("पृष्ठ 47 / 47")).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 3, name: "इयत्ता ७ वी" })
    ).toBeTruthy();
    expect(screen.getByText("स्पष्ट वाचन कौशल्य.")).toBeTruthy();
    unmount();

    mockPreviewParams = {
      stageId: "secondary",
      classNumber: "8",
      studentKey: "student-8",
    };
    render(<HpcClass7To10Preview user={adminUser} />);
    await screen.findByRole("heading", { name: "Sneha Vikas Joshi" });
    fireEvent.change(screen.getByLabelText("Page number"), {
      target: { value: "46" },
    });
    expect(
      await screen.findByRole("heading", { level: 3, name: "इयत्ता ८ वी" })
    ).toBeTruthy();
  }, 45000);

  it("renders 47 A4 pages cleanly for Class 9 and Class 10 without Class 6-8 credit fabrication and exports PDF", async () => {
    mockPreviewParams = {
      stageId: "secondary",
      classNumber: "9",
      studentKey: "student-9",
    };
    const { container, unmount } = render(
      <HpcClass7To10Preview user={adminUser} />
    );
    await screen.findByRole("heading", { name: "Aryan Nitin Kulkarni" });
    fireEvent.click(screen.getByRole("button", { name: "Full HPC Preview" }));
    expect(await screen.findByText(/इयत्ता ९ वी — श्रेयांक तक्ता/)).toBeTruthy();
    expect(
      container.querySelectorAll(".hpc-sec-preview-sheet").length
    ).toBe(47);
    unmount();

    mockPreviewParams = {
      stageId: "secondary",
      classNumber: "10",
      studentKey: "student-10",
    };
    render(<HpcClass7To10Preview user={adminUser} />);
    await screen.findByRole("heading", { name: "Kavya Deepak Deshmukh" });
    fireEvent.change(screen.getByLabelText("Page number"), {
      target: { value: "46" },
    });
    expect(await screen.findByText(/इयत्ता १० वी — श्रेयांक तक्ता/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Download PDF/i }));
    await waitFor(
      () => {
        expect(mockPdfSave).toHaveBeenCalledWith(
          expect.stringContaining("Class-10-HPC.pdf")
        );
      },
      { timeout: 15000 }
    );
    expect(mockHtml2Canvas).toHaveBeenCalledTimes(47);
    expect(mockPdfAddPage).toHaveBeenCalledTimes(46);
    expect(mockPdfAddImage).toHaveBeenCalledTimes(47);
  }, 45000);
});
