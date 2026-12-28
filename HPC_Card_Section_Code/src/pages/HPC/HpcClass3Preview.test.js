import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcCommonPreview from "./HpcCommonPreview";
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
  stageId: "preparatory",
  classNumber: "3",
  studentKey: "student-3",
};
let mockPreviewSearch = new URLSearchParams(
  "academicYear=2026-2027&studentName=Abhi%20Patil"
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
const mockPdfRect = jest.fn();
const mockPdfSetDrawColor = jest.fn();
const mockPdfSetFillColor = jest.fn();
const mockPdfSetLineWidth = jest.fn();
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

describe("Common Class 3-6 HPC preview and PDF export", () => {
  let originalRequestAnimationFrame;

  beforeEach(() => {
    originalRequestAnimationFrame = window.requestAnimationFrame;
    mockPreviewParams = {
      stageId: "preparatory",
      classNumber: "3",
      studentKey: "student-3",
    };
    mockPreviewSearch = new URLSearchParams(
      "academicYear=2026-2027&studentName=Abhi%20Patil"
    );
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    fetchHpcSettingsAndStudents.mockResolvedValue({
      students: [
        {
          id: "student-3",
          stdName: "Abhi",
          stdFather: "Raj",
          stdSurname: "Patil",
          currentClass: "Class III",
          division: "A",
          rollNo: "1",
        },
        {
          id: "student-4",
          stdName: "Meera",
          stdFather: "Suresh",
          stdSurname: "Kulkarni",
          currentClass: "Class IV",
          division: "B",
          rollNo: "4",
        },
        {
          id: "student-5",
          stdName: "Kabir",
          stdFather: "Vikas",
          stdSurname: "Deshmukh",
          currentClass: "Class V",
          division: "B",
          rollNo: "5",
        },
        {
          id: "student-6",
          stdName: "Ananya",
          stdFather: "Prakash",
          stdSurname: "Joshi",
          currentClass: "Class VI",
          division: "A",
          rollNo: "6",
        },
      ],
    });
    fetchHpcSchoolInfo.mockResolvedValue({ schoolName: "Sanika School" });
    mockNavigate.mockClear();
    mockHtml2Canvas.mockReset().mockResolvedValue({
      width: 1588,
      height: 2246,
      toDataURL: () => "data:image/jpeg;base64,abc",
    });
    mockPdfSave.mockReset();
    mockPdfAddPage.mockReset();
    mockPdfAddImage.mockReset();
    mockPdfRect.mockReset();
    mockPdfSetDrawColor.mockReset();
    mockPdfSetFillColor.mockReset();
    mockPdfSetLineWidth.mockReset();
    mockJsPdf.mockReset().mockReturnValue({
      addPage: mockPdfAddPage,
      addImage: mockPdfAddImage,
      rect: mockPdfRect,
      setDrawColor: mockPdfSetDrawColor,
      setFillColor: mockPdfSetFillColor,
      setLineWidth: mockPdfSetLineWidth,
      save: mockPdfSave,
    });
  });

  afterEach(() => {
    window.requestAnimationFrame = originalRequestAnimationFrame;
  });

  it("renders all 34 Class 3 sheets with saved content and isolates Class 2 and Class 4 data", async () => {
    saveHpcRecord("school-1", {
      studentKey: "student-3",
      studentName: "Abhi Raj Patil",
      className: "Class II",
      classNumber: 2,
      academicYear: "2026-2027",
      sections: {
        class2Hpc: {
          pages: {
            "student-introduction": {
              introductionText: "CLASS2_ISOLATED_ONLY",
            },
          },
        },
      },
    });
    saveHpcRecord("school-1", {
      studentKey: "student-3",
      studentName: "Abhi Raj Patil",
      className: "Class 3",
      classNumber: 3,
      academicYear: "2026-2027",
      sections: {
        commonHpc: {
          pages: {
            "student-introduction": {
              studentName: "Abhi Raj Patil",
              schoolName: "Sanika School",
              className: "तिसरी",
            },
            "languageR1-term-1": {
              capabilityRatings: {
                awareness: "proficient",
                sensitivity: "proficient",
                creativity: "advanced",
              },
              observations: "Class 3 R1 observation",
            },
          },
        },
      },
      commonPageStatuses: {
        "student-introduction": "Completed",
        "languageR1-term-1": "Completed",
      },
    });

    const { container } = render(
      <HpcCommonPreview user={{ role: "admin" }} />
    );

    await screen.findByText("1/12 sections complete");
    await waitFor(() => {
      expect(container.querySelectorAll(".hpc-preview-sheet")).toHaveLength(34);
    });
    expect(screen.getByText("Class 3 R1 observation")).toBeTruthy();
    expect(screen.queryByText("CLASS2_ISOLATED_ONLY")).toBeNull();
    expect(screen.queryByText("इयत्ता ४ थी")).toBeNull();

    // Test single-page section mode navigation
    fireEvent.change(screen.getByLabelText("Page number"), {
      target: { value: "34" },
    });
    await waitFor(() => {
      expect(container.querySelectorAll(".hpc-preview-sheet")).toHaveLength(1);
    });
    expect(
      container.querySelector(
        '[aria-label="Page 34: HPC द्वारे मिळवलेले श्रेयांक — राष्ट्रीय श्रेयांक आराखडा (NCFF)"]'
      )
    ).toBeTruthy();
  });

  it("exports all 12 section sheets using A4 portrait PDF settings for Classes 3, 4, 5, and 6", async () => {
    window.requestAnimationFrame = (callback) => {
      callback();
      return 1;
    };

    const classCases = [
      {
        cls: "3",
        stage: "preparatory",
        key: "student-3",
        name: "Abhi Raj Patil",
        file: "Abhi-Raj-Patil-2026-2027-Class-3-HPC.pdf",
        marker: "तिसरी",
      },
      {
        cls: "4",
        stage: "preparatory",
        key: "student-4",
        name: "Meera Suresh Kulkarni",
        file: "Meera-Suresh-Kulkarni-2026-2027-Class-4-HPC.pdf",
        marker: "इयत्ता ४ थी साठी राष्ट्रीय श्रेयांक आराखडा",
      },
      {
        cls: "5",
        stage: "preparatory",
        key: "student-5",
        name: "Kabir Vikas Deshmukh",
        file: "Kabir-Vikas-Deshmukh-2026-2027-Class-5-HPC.pdf",
        marker: "इयत्ता ५ वी साठी राष्ट्रीय श्रेयांक आराखडा",
      },
      {
        cls: "6",
        stage: "middle",
        key: "student-6",
        name: "Ananya Prakash Joshi",
        file: "Ananya-Prakash-Joshi-2026-2027-Class-6-HPC.pdf",
        marker: "Class 6 NCF credit values are not present",
      },
    ];

    for (const item of classCases) {
      mockHtml2Canvas.mockClear();
      mockPdfSave.mockClear();
      mockPdfAddPage.mockClear();
      mockPdfAddImage.mockClear();
      mockPdfRect.mockClear();

      mockPreviewParams = {
        stageId: item.stage,
        classNumber: item.cls,
        studentKey: item.key,
      };
      mockPreviewSearch = new URLSearchParams(
        `academicYear=2026-2027&studentName=${encodeURIComponent(item.name)}`
      );

      const { unmount } = render(<HpcCommonPreview user={{ role: "admin" }} />);
      await screen.findByRole("heading", { name: item.name });
      expect(
        screen.getAllByText((text) => text.includes(item.marker)).length
      ).toBeGreaterThan(0);

      fireEvent.click(screen.getByRole("button", { name: /Download PDF/i }));
      await waitFor(() => expect(mockPdfSave).toHaveBeenCalledTimes(1));

      expect(mockPdfSave).toHaveBeenCalledWith(item.file);
      expect(mockHtml2Canvas).toHaveBeenCalledTimes(34);
      expect(mockPdfAddPage).toHaveBeenCalledTimes(33);
      expect(mockPdfAddImage).toHaveBeenCalledTimes(34);
      expect(mockPdfRect).toHaveBeenCalled();
      unmount();
    }
  });
});
