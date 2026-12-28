import React from "react";
import {
  afterEach,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import HpcClass2Preview from "./HpcClass2Preview";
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
const mockSavePdf = jest.fn().mockResolvedValue(undefined);
const mockFromPdfElement = jest.fn().mockReturnValue({ save: mockSavePdf });
const mockSetPdfOptions = jest.fn().mockReturnValue({
  from: mockFromPdfElement,
});
const mockHtml2pdf = jest.fn(() => ({ set: mockSetPdfOptions }));
jest.mock("react-router-dom", () => {
  const actual = jest.requireActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({
      stageId: "foundational",
      classNumber: "2",
      studentKey: "student-2",
    }),
    useSearchParams: () => [
      new URLSearchParams("academicYear=2026-2027&studentName=Class%202%20Student"),
    ],
  };
});

jest.mock("html2pdf.js", () => ({
  __esModule: true,
  default: mockHtml2pdf,
}));

describe("Class 2 HPC preview", () => {
  let originalRequestAnimationFrame;

  beforeEach(() => {
    originalRequestAnimationFrame = window.requestAnimationFrame;
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    fetchHpcSettingsAndStudents.mockResolvedValue({
      students: [
        {
          id: "student-2",
          stdName: "Class 2",
          stdFather: "Student",
          stdSurname: "Example",
          currentClass: "Class II",
          division: "A",
          rollNo: "12",
        },
      ],
    });
    fetchHpcSchoolInfo.mockResolvedValue({ schoolName: "Example School" });
    mockNavigate.mockClear();
    mockSavePdf.mockClear();
    mockFromPdfElement.mockClear();
    mockSetPdfOptions.mockClear();
    mockHtml2pdf.mockClear();
  });

  afterEach(() => {
    window.requestAnimationFrame = originalRequestAnimationFrame;
  });

  it("renders all 19 pages in order and identifies an empty HPC as pending", async () => {
    const { container } = render(<HpcClass2Preview user={{ role: "admin" }} />);

    await screen.findByText("0/19 pages complete");
    await waitFor(() => {
      expect(container.querySelectorAll(".hpc-class2-preview-sheet")).toHaveLength(19);
    });
    expect(container.querySelector('[aria-label="Page 1: विद्यार्थी परिचय पत्र"]'))
      .toBeTruthy();
    expect(container.querySelector('[aria-label="Page 19: माझ्या नोंदी : द्वितीय सत्र"]'))
      .toBeTruthy();
    expect(screen.getByText("Incomplete Class 2 sections")).toBeTruthy();
  });

  it("supports page-number navigation in single-page mode", async () => {
    const { container } = render(<HpcClass2Preview user={{ role: "admin" }} />);
    await screen.findByText("0/19 pages complete");

    fireEvent.change(screen.getByLabelText("Page number"), {
      target: { value: "16" },
    });

    await waitFor(() => {
      expect(container.querySelectorAll(".hpc-class2-preview-sheet")).toHaveLength(1);
    });
    expect(container.querySelector('[aria-label="Page 16: शैक्षणिक वर्षाचा सारांश"]'))
      .toBeTruthy();
  });

  it("exports exactly 19 preview sheets using A4 portrait settings", async () => {
    window.requestAnimationFrame = (callback) => {
      callback();
      return 1;
    };
    const { container } = render(<HpcClass2Preview user={{ role: "admin" }} />);
    await screen.findByText("0/19 pages complete");
    fireEvent.click(screen.getByRole("button", { name: /Download PDF/i }));

    await waitFor(() => expect(mockSavePdf).toHaveBeenCalledTimes(1));
    const element = mockFromPdfElement.mock.calls[0][0];
    expect(element).toBe(container.querySelector(".hpc-class2-preview-pages"));
    expect(element.querySelectorAll(".hpc-preview-sheet")).toHaveLength(19);
    expect(mockSetPdfOptions).toHaveBeenCalledWith(
      expect.objectContaining({
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: {
          mode: ["css", "legacy"],
          after: ".hpc-preview-sheet",
        },
      })
    );
  });

  it("does not display Class 1 assessment content in the Class 2 preview", async () => {
    saveHpcRecord("school-1", {
      studentKey: "student-2",
      studentName: "Student Example",
      className: "Class I",
      classNumber: 1,
      academicYear: "2026-2027",
      sections: {
        physicalHealthDevelopment: {
          "Session 1": { competencies: "CLASS1_ONLY_CONTENT" },
        },
      },
    });

    render(<HpcClass2Preview user={{ role: "admin" }} />);
    await screen.findByText("0/19 pages complete");

    expect(screen.queryByText("CLASS1_ONLY_CONTENT")).toBeNull();
  });
});
