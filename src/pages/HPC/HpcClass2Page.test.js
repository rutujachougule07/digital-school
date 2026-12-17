import React from "react";
import {
  afterEach,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import HpcClass2Page from "./HpcClass2Page";
import {
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcRecord,
  getHpcRecords,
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
let mockRouteParams = {
  pageId: "student-introduction",
  stageId: "foundational",
  classNumber: "2",
  studentKey: "student-2",
};
let mockSearchParams = new URLSearchParams(
  "academicYear=2026-2027&studentName=Class%202%20Student"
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
let originalImage;
let originalCanvasGetContext;
let originalCanvasToDataURL;

describe("Class 2 HPC page persistence", () => {
  beforeEach(() => {
    originalImage = global.Image;
    originalCanvasGetContext = HTMLCanvasElement.prototype.getContext;
    originalCanvasToDataURL = HTMLCanvasElement.prototype.toDataURL;
    mockRouteParams = {
      pageId: "student-introduction",
      stageId: "foundational",
      classNumber: "2",
      studentKey: "student-2",
    };
    mockSearchParams = new URLSearchParams(
      "academicYear=2026-2027&studentName=Class%202%20Student"
    );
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
      defaultSettings: { defaultYear: "2026-2027" },
    });
    fetchHpcSchoolInfo.mockResolvedValue({ schoolName: "Example School" });
    mockNavigate.mockClear();
  });

  afterEach(() => {
    global.Image = originalImage;
    HTMLCanvasElement.prototype.getContext = originalCanvasGetContext;
    HTMLCanvasElement.prototype.toDataURL = originalCanvasToDataURL;
  });

  it("saves and updates a Class 2 draft without changing a Class 1 record", async () => {
    saveHpcRecord("school-1", {
      studentKey: "student-2",
      studentName: "Class 1 Student",
      className: "Class I",
      classNumber: 1,
      academicYear: "2026-2027",
      sections: { preservedClass1: { value: "unchanged" } },
    });

    render(<HpcClass2Page user={adminUser} />);
    await screen.findByRole("heading", { name: "Student Introduction" });
    fireEvent.change(screen.getByLabelText("Student introduction *"), {
      target: { value: "A saved Class 2 introduction." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      expect(
        getHpcRecord("school-1", "2026-2027", 2, "student-2")
          .sections.class2Hpc.pages["student-introduction"].introductionText
      ).toBe("A saved Class 2 introduction.");
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(getHpcRecords("school-1", "2026-2027")).toHaveLength(2);
    expect(
      getHpcRecord("school-1", "2026-2027", 1, "student-2")
        .sections.preservedClass1.value
    ).toBe("unchanged");
    expect(getHpcRecord("school-1", "2026-2027", 2, "student-2").status)
      .toBe("In Progress");
  });

  it("does not mark an empty page complete", async () => {
    render(<HpcClass2Page user={adminUser} />);
    await screen.findByRole("heading", { name: "Student Introduction" });
    fireEvent.click(screen.getByRole("button", { name: "Mark Page Complete" }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(getHpcRecords("school-1", "2026-2027")).toHaveLength(0);
  });

  it("accepts and compresses a student photograph", async () => {
    global.Image = class MockImage {
      width = 800;
      height = 600;

      set src(value) {
        this.imageSource = value;
        Promise.resolve().then(() => this.onload?.());
      }
    };
    HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
      drawImage: jest.fn(),
    }));
    HTMLCanvasElement.prototype.toDataURL = jest.fn(
      () => "data:image/jpeg;base64,compressed-photo"
    );

    render(<HpcClass2Page user={adminUser} />);
    await screen.findByRole("heading", { name: "Student Introduction" });
    const photo = new File(["image"], "student.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Student photograph"), {
      target: { files: [photo] },
    });

    expect(
      await screen.findByAltText("Class 2 Student Example profile")
    ).toBeTruthy();
    expect(HTMLCanvasElement.prototype.toDataURL).toHaveBeenCalledWith(
      "image/jpeg",
      0.72
    );
  });

  it("saves monthly attendance and both term measurements only when complete", async () => {
    mockRouteParams = { ...mockRouteParams, pageId: "general-information" };
    render(<HpcClass2Page user={adminUser} />);
    await screen.findByRole("heading", { name: "General Information" });

    [
      "June", "July", "August", "September", "October", "November",
      "December", "January", "February", "March", "April", "May",
    ].forEach((month) => {
      fireEvent.change(screen.getByLabelText(`${month} *`), {
        target: { value: "12" },
      });
    });
    const heights = screen.getAllByLabelText("Height (cm) *");
    const weights = screen.getAllByLabelText("Weight (kg) *");
    fireEvent.change(heights[0], { target: { value: "120" } });
    fireEvent.change(weights[0], { target: { value: "24" } });
    fireEvent.change(heights[1], { target: { value: "121" } });
    fireEvent.change(weights[1], { target: { value: "25" } });
    fireEvent.click(screen.getByRole("button", { name: "Mark Page Complete" }));

    await waitFor(() => {
      const record = getHpcRecord("school-1", "2026-2027", 2, "student-2");
      expect(record.class2PageStatuses["general-information"]).toBe("Completed");
      expect(
        record.sections.class2Hpc.pages["general-information"].attendance.May
      ).toBe("12");
      expect(
        record.sections.class2Hpc.pages["general-information"].measurements.term2
      ).toEqual({ height: "121", weight: "25" });
    });
  });

  it("saves an assessment against configured Class 2 criteria and restores it", async () => {
    mockRouteParams = {
      ...mockRouteParams,
      pageId: "physicalHealthDevelopment-term-1",
    };
    const { unmount } = render(<HpcClass2Page user={adminUser} />);
    await screen.findByRole("heading", {
      name: "Physical and Health Development",
    });

    fireEvent.click(screen.getByText("Configure Class 2 assessment content"));
    fireEvent.change(screen.getAllByLabelText("Indicator / competency")[0], {
      target: { value: "Authorized Class 2 indicator" },
    });
    fireEvent.click(screen.getByLabelText("Teacher assessment"));
    fireEvent.click(screen.getByLabelText("Student self-assessment"));
    fireEvent.click(
      screen.getByRole("button", { name: "Save assessment configuration" })
    );

    fireEvent.change(screen.getByLabelText("Teacher assessment *"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText("Student self-assessment *"), {
      target: { value: "1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));
    await waitFor(() => {
      const record = getHpcRecord("school-1", "2026-2027", 2, "student-2");
      expect(
        record.sections.class2Hpc.pages[
          "physicalHealthDevelopment-term-1"
        ].responses["row-1"]
      ).toEqual({ teacher: "2", self: "1" });
    });
    unmount();

    mockRouteParams = {
      ...mockRouteParams,
      pageId: "physicalHealthDevelopment-term-1",
    };
    const restored = render(<HpcClass2Page user={adminUser} />);
    await screen.findByRole("heading", {
      name: "Physical and Health Development",
    });
    expect(screen.getByLabelText("Teacher assessment *")).toHaveValue("2");
    fireEvent.change(screen.getByLabelText("Teacher assessment *"), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));
    await waitFor(() => {
      expect(
        getHpcRecord("school-1", "2026-2027", 2, "student-2").sections
          .class2Hpc.pages["physicalHealthDevelopment-term-1"].responses[
          "row-1"
        ].teacher
      ).toBe("3");
    });
    restored.unmount();

    mockRouteParams = {
      ...mockRouteParams,
      pageId: "physicalHealthDevelopment-term-2",
    };
    const termTwo = render(<HpcClass2Page user={adminUser} />);
    await screen.findByRole("heading", {
      name: "Physical and Health Development",
    });
    expect(screen.getByLabelText("Teacher assessment *")).toHaveValue("");
    termTwo.unmount();
  });

  it("stores first- and second-term student notes independently", async () => {
    mockRouteParams = { ...mockRouteParams, pageId: "my-records-term-1" };
    const firstTerm = render(<HpcClass2Page user={adminUser} />);
    await screen.findByRole("heading", { name: "My Records — First Term" });
    fireEvent.change(screen.getByLabelText("My notes *"), {
      target: { value: "First term note." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));
    await waitFor(() => {
      expect(
        getHpcRecord("school-1", "2026-2027", 2, "student-2")
          .sections.class2Hpc.pages["my-records-term-1"].notes
      ).toBe("First term note.");
    });
    firstTerm.unmount();

    mockRouteParams = { ...mockRouteParams, pageId: "my-records-term-2" };
    render(<HpcClass2Page user={adminUser} />);
    await screen.findByRole("heading", { name: "My Records — Second Term" });
    expect(screen.getByLabelText("My notes *")).toHaveValue("");
    fireEvent.change(screen.getByLabelText("My notes *"), {
      target: { value: "Second term note." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    await waitFor(() => {
      const record = getHpcRecord("school-1", "2026-2027", 2, "student-2");
      expect(record.sections.class2Hpc.pages["my-records-term-1"].notes)
        .toBe("First term note.");
      expect(record.sections.class2Hpc.pages["my-records-term-2"].notes)
        .toBe("Second term note.");
    });
  });
});
