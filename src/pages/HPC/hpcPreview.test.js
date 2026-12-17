import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import HpcPreview from "./HpcPreview";
import {
  appendHpcCanvasToPdf,
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcRecords,
  saveHpcRecord,
} from "./hpcService";
import {
  buildHpcPreviewPages,
  getHpcPreviewCompletion,
  getPendingHpcSections,
  HPC_PREVIEW_PAGE_COUNT,
} from "./hpcPreviewData";

jest.mock("./hpcService", () => {
  const actual = jest.requireActual("./hpcService");
  return {
    ...actual,
    fetchHpcSchoolInfo: jest.fn(),
    fetchHpcSettingsAndStudents: jest.fn(),
    getHpcRecords: jest.fn(),
  };
});

const mockHtml2Canvas = jest.fn();
const mockPdfAddPage = jest.fn();
const mockPdfAddImage = jest.fn();
const mockPdfSave = jest.fn();

jest.mock("html2canvas", () => ({
  __esModule: true,
  default: (...args) => mockHtml2Canvas(...args),
}));

jest.mock("jspdf", () => ({
  __esModule: true,
  jsPDF: function MockJsPDF() {
    return {
      addPage: mockPdfAddPage,
      addImage: mockPdfAddImage,
      save: mockPdfSave,
    };
  },
}));

const adminUser = {
  status:
    "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764",
};

describe("Class 1 HPC preview", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    fetchHpcSettingsAndStudents.mockResolvedValue({
      defaultSettings: { defaultYear: "2026-2027" },
      students: [
        {
          id: "student-1",
          rollNo: "1",
          stdName: "Ravi",
          stdSurname: "Patil",
          currentClass: "Class I",
          division: "A",
        },
        {
          id: "student-2",
          rollNo: "2",
          stdName: "Sneha",
          stdSurname: "Deshmukh",
          currentClass: "Class II",
          division: "B",
        },
      ],
    });
    fetchHpcSchoolInfo.mockResolvedValue({ schoolName: "Example School" });
    getHpcRecords.mockReturnValue([]);
  });

  it("builds the 19 pages in the prescribed section and session order", () => {
    const record = {
      sectionStatuses: {},
      sections: {
        physicalHealthDevelopment: {
          "Session 1": { activities: "Term one" },
          "Session 2": { activities: "Term two" },
        },
        socialEmotionalEthicalDevelopment: {},
        cognitiveDevelopment: {},
        languageLiteracyDevelopment: {},
        creativityCulturalDevelopment: {},
        positiveLearningHabits: {},
        myRecords: {
          session1: { firstTermNotes: "Memory one" },
          session2: { secondTermNotes: "Memory two" },
        },
      },
    };
    const pages = buildHpcPreviewPages(record);

    expect(pages).toHaveLength(HPC_PREVIEW_PAGE_COUNT);
    expect(HPC_PREVIEW_PAGE_COUNT).toBe(13);
    expect(pages[0].title).toBe("विद्यार्थ्याचा परिचय");
    expect(pages[1].title).toBe("सामान्य माहिती");
    expect(pages[2].title).toBe("मी आणि माझे आजूबाजूचे");
    expect(pages[3].sessions["Session 1"].activities).toBe("Term one");
    expect(pages[3].sessions["Session 2"].activities).toBe("Term two");
    expect(pages[9].title).toBe("विकास क्षेत्र मूल्यांकन · प्रमुख कामगिरी वर्णन विधाने");
    expect(pages[10].title).toBe("शैक्षणिक वर्षाचा सारांश");
    expect(pages[11].title).toBe("वार्षिक सर्वांगीण अभिप्राय");
    expect(pages[12].title).toBe("माझ्या नोंदी");
    expect(pages[12].sessions["Session 1"].firstTermNotes).toBe("Memory one");
    expect(pages[12].sessions["Session 2"].secondTermNotes).toBe("Memory two");
  });

  it("marks absent data and unconnected HPC sections as pending", () => {
    const completion = getHpcPreviewCompletion(null);
    const pending = getPendingHpcSections(null);
    const blankRecord = {
      sectionStatuses: { studentIntroduction: "Completed" },
      sections: {
        studentIntroductionAndGeneralInformation: {
          studentName: "",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      },
    };

    expect(completion).toEqual({
      total: 13,
      completed: 0,
      pending: 13,
      isComplete: false,
    });
    expect(pending.some((section) => section.id === "developmentAreaAssessment")).toBe(
      true
    );
    expect(buildHpcPreviewPages(blankRecord)[0].status).toBe("Pending");
  });

  it("navigates 13 section pages and clearly shows incomplete sections", async () => {
    render(
      <MemoryRouter
        initialEntries={[
          "/hpc-preview/foundational/1/student-1?academicYear=2026-2027",
        ]}
      >
        <Routes>
          <Route
            path="/hpc-preview/:stageId/:classNumber/:studentKey"
            element={<HpcPreview user={adminUser} />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: "Ravi Patil" })).toBeTruthy();
    expect(screen.getByText("समग्र प्रगतिपत्रक (HPC)")).toBeTruthy();
    expect(screen.getByText("पायाभूत स्तर")).toBeTruthy();
    expect(screen.getByText("विद्यार्थी परिचय पत्र")).toBeTruthy();
    expect(screen.getByText("13 sections pending or in progress.")).toBeTruthy();
    expect(screen.queryByText("Incomplete or unconnected HPC sections")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Next Page/i }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "सामान्य माहिती" })
      ).toBeTruthy();
    });
    fireEvent.change(screen.getByLabelText("Page number"), {
      target: { value: "13" },
    });
    expect(
      screen.getByRole("heading", { name: "माझ्या नोंदी" })
    ).toBeTruthy();
    expect(screen.getByText("माझ्या नोंदी : प्रथम सत्र")).toBeTruthy();
    expect(screen.getByText("माझ्या नोंदी : द्वितीय सत्र")).toBeTruthy();
  });

  it("renders the exact same 13-page Class 1 HPC section preview format for Class 2", async () => {
    render(
      <MemoryRouter
        initialEntries={[
          "/hpc-preview/foundational/2/student-2?academicYear=2026-2027",
        ]}
      >
        <Routes>
          <Route
            path="/hpc-preview/:stageId/:classNumber/:studentKey"
            element={<HpcPreview user={adminUser} />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Sneha Deshmukh" })
    ).toBeTruthy();
    expect(screen.getByText("CLASS 2 · HOLISTIC PROGRESS CARD")).toBeTruthy();
    expect(screen.getAllByText(/Class II · B/).length).toBeGreaterThan(0);
    expect(screen.getByText("13 sections pending or in progress.")).toBeTruthy();
    expect(screen.queryByText("Incomplete or unconnected HPC sections")).toBeNull();

    fireEvent.change(screen.getByLabelText("Page number"), {
      target: { value: "13" },
    });
    expect(
      screen.getByRole("heading", { name: "माझ्या नोंदी" })
    ).toBeTruthy();
  });

  it("exports all 13 Class 1 section sheets as single A4 pages without blank trailing pages", async () => {
    const origRaf = window.requestAnimationFrame;
    window.requestAnimationFrame = (cb) => {
      cb();
      return 1;
    };
    mockHtml2Canvas.mockReset();
    mockHtml2Canvas.mockResolvedValue({
      width: 1588,
      height: 2246, // slightly taller than 16:22.6 A4 ratio (297.1mm) to verify single-page fit
      toDataURL: () => "data:image/jpeg;base64,AAA",
    });
    mockPdfAddPage.mockReset();
    mockPdfAddImage.mockReset();
    mockPdfSave.mockReset();

    try {
      render(
        <MemoryRouter
          initialEntries={[
            "/hpc-preview/foundational/1/student-1?academicYear=2026-2027",
          ]}
        >
          <Routes>
            <Route
              path="/hpc-preview/:stageId/:classNumber/:studentKey"
              element={<HpcPreview user={adminUser} />}
            />
          </Routes>
        </MemoryRouter>
      );

      expect(await screen.findByRole("heading", { name: "Ravi Patil" })).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: /Download PDF/i }));

      await waitFor(() => {
        expect(mockPdfSave).toHaveBeenCalledTimes(1);
      });
      expect(mockHtml2Canvas).toHaveBeenCalledTimes(13);
      expect(mockPdfAddImage).toHaveBeenCalledTimes(13);
      expect(mockPdfAddPage).toHaveBeenCalledTimes(12);
    } finally {
      window.requestAnimationFrame = origRaf;
    }
  });

  it("draws consistent outer and inner borders on every exported PDF page including overflow slices", () => {
    const pdf = {
      addPage: jest.fn(),
      addImage: jest.fn(),
      setFillColor: jest.fn(),
      setDrawColor: jest.fn(),
      setLineWidth: jest.fn(),
      rect: jest.fn(),
    };

    appendHpcCanvasToPdf(
      pdf,
      { width: 1588, height: 2246, toDataURL: () => "data:image/jpeg;base64,P1" },
      true
    );
    appendHpcCanvasToPdf(
      pdf,
      { width: 1588, height: 4400, toDataURL: () => "data:image/jpeg;base64,P2" },
      false
    );

    expect(pdf.addPage).toHaveBeenCalledTimes(2);
    expect(pdf.addImage).toHaveBeenCalledTimes(3);
    expect(pdf.rect).toHaveBeenCalledWith(4, 4, 202, 289);
    expect(pdf.rect).toHaveBeenCalledWith(6.5, 6.5, 197, 284);
    expect(
      pdf.rect.mock.calls.filter(
        ([x, y, w, h, style]) => !style && x === 4 && y === 4 && w === 202 && h === 289
      )
    ).toHaveLength(3);
    expect(
      pdf.rect.mock.calls.filter(
        ([x, y, w, h, style]) => !style && x === 6.5 && y === 6.5 && w === 197 && h === 284
      )
    ).toHaveLength(3);
  });

  it("renders structured sections for General Information (Page 2) and Myself & Surroundings (Page 3)", async () => {
    saveHpcRecord("school-1", {
      studentKey: "student-1",
      academicYear: "2026-2027",
      classNumber: "1",
      className: "Class I",
      sectionStatuses: {},
      sections: {
        studentIntroductionAndGeneralInformation: {
          studentName: "Ravi Patil",
          dob: "2020-05-10",
          fatherName: "Suresh Patil",
          penNumber: "PEN-123",
        },
        myselfAndMySurroundings: {
          age: "6",
          homeAddress: "Pune",
          dream: "Scientist",
          friends: ["Aarav", "Meera"],
          interests: ["reading", "art"],
          favouriteColour: "Blue",
        },
      },
    });

    render(
      <MemoryRouter
        initialEntries={[
          "/hpc-preview/foundational/1/student-1?academicYear=2026-2027",
        ]}
      >
        <Routes>
          <Route
            path="/hpc-preview/:stageId/:classNumber/:studentKey"
            element={<HpcPreview user={adminUser} />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: "Ravi Patil" })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Page number"), {
      target: { value: "2" },
    });
    expect(screen.getByText("विद्यार्थी वैयक्तिक माहिती")).toBeTruthy();
    expect(screen.getByText("शाळा व शासकीय नोंदणी तपशील")).toBeTruthy();
    expect(screen.getByText("पालक व कुटुंबाची माहिती")).toBeTruthy();
    expect(screen.getByText("PEN-123")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Page number"), {
      target: { value: "3" },
    });
    expect(screen.getByText("माझ्या आवडत्या गोष्टी")).toBeTruthy();
    expect(screen.getByText("Scientist")).toBeTruthy();
    expect(screen.getByText("Aarav")).toBeTruthy();
    expect(screen.getByText("✓ वाचन")).toBeTruthy();
    expect(screen.getByText("✓ कला")).toBeTruthy();
  });
});
