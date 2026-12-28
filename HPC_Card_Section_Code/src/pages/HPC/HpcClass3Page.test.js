import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcCommonPage from "./HpcCommonPage";
import HpcStudentProfilePlaceholder from "./HpcStudentProfilePlaceholder";
import {
  fetchHpcSchoolInfo,
  fetchHpcSettingsAndStudents,
  getHpcRecord,
  getHpcRecords,
  saveHpcRecord,
} from "./hpcService";
import {
  HPC_COMMON_PAGE_DEFINITIONS,
  HPC_COMMON_PARENT_QUESTIONS,
  HPC_COMMON_PEER_FEEDBACK_QUESTIONS,
  HPC_COMMON_SCHOOL_FEELING_QUESTIONS,
  HPC_COMMON_SUBJECT_DEFINITIONS,
  HPC_COMMON_SUBJECT_SELF_QUESTIONS,
} from "./hpcClass3To6Config";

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
  stageId: "preparatory",
  classNumber: "3",
  studentKey: "student-3",
};
let mockSearchParams = new URLSearchParams(
  "academicYear=2026-2027&studentName=Abhi%20Patil"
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

describe("Common Class 3-6 HPC pages and profile integration", () => {
  beforeEach(() => {
    mockRouteParams = {
      pageId: "student-introduction",
      stageId: "preparatory",
      classNumber: "3",
      studentKey: "student-3",
    };
    mockSearchParams = new URLSearchParams(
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
          division: "A",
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
      defaultSettings: { defaultYear: "2026-2027" },
    });
    fetchHpcSchoolInfo.mockResolvedValue({
      schoolName: "Sanika School",
      district: "Sangli",
      udiseNumber: "school-1",
    });
    mockNavigate.mockClear();
  });

  it("routes Classes 3, 4, 5, and 6 through the common 12-section profile and preview workflow", async () => {
    const cases = [
      { cls: "3", stage: "preparatory", key: "student-3", name: "Abhi Raj Patil" },
      { cls: "4", stage: "preparatory", key: "student-4", name: "Meera Suresh Kulkarni" },
      { cls: "5", stage: "preparatory", key: "student-5", name: "Kabir Vikas Deshmukh" },
      { cls: "6", stage: "middle", key: "student-6", name: "Ananya Prakash Joshi" },
    ];

    for (const item of cases) {
      mockNavigate.mockClear();
      mockRouteParams = {
        pageId: "student-introduction",
        stageId: item.stage,
        classNumber: item.cls,
        studentKey: item.key,
      };
      const { unmount } = render(
        <HpcStudentProfilePlaceholder user={adminUser} />
      );
      expect(await screen.findByText(item.name)).toBeTruthy();
      expect(screen.getByText("Language Education (R1)")).toBeTruthy();
      expect(
        screen.getByText("HPC Credit and Reference Information")
      ).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Start Assessment" }));
      expect(mockNavigate).toHaveBeenCalledWith(
        `/hpc-common/student-introduction/${item.stage}/${item.cls}/${item.key}?academicYear=2026-2027&studentName=${encodeURIComponent(
          item.name
        )}`
      );

      fireEvent.click(screen.getByRole("button", { name: "View HPC Card" }));
      expect(mockNavigate).toHaveBeenCalledWith(
        `/hpc-common-preview/${item.stage}/${item.cls}/${item.key}?academicYear=2026-2027&studentName=${encodeURIComponent(
          item.name
        )}`
      );
      unmount();
    }
  });

  it("rejects Class 1 and Class 2 route params on the common Class 3-6 pages", async () => {
    mockRouteParams = { ...mockRouteParams, classNumber: "2" };
    render(<HpcCommonPage user={adminUser} />);
    expect(await screen.findByText("HPC could not be loaded")).toBeTruthy();
  });

  it("keeps Class 1, Class 2, Class 3, Class 4, Class 5, and Class 6 records strictly separated", async () => {
    saveHpcRecord("school-1", {
      studentKey: "student-3",
      studentName: "Class 1 Copy",
      className: "Class I",
      classNumber: 1,
      academicYear: "2026-2027",
      sections: { class1Marker: "keep-class-1" },
    });
    saveHpcRecord("school-1", {
      studentKey: "student-3",
      studentName: "Class 2 Copy",
      className: "Class II",
      classNumber: 2,
      academicYear: "2026-2027",
      sections: {
        class2Hpc: {
          pages: {
            "student-introduction": { introductionText: "keep-class-2" },
          },
        },
      },
    });

    const { unmount } = render(<HpcCommonPage user={adminUser} />);
    await screen.findByRole("heading", { name: "Student Introduction" });
    fireEvent.change(screen.getByLabelText("जन. रजि. नं. (G.R. No.)"), {
      target: { value: "GR-301" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));

    await waitFor(() => {
      const saved3 = getHpcRecord("school-1", "2026-2027", 3, "student-3");
      expect(
        saved3.sections.commonHpc.pages["student-introduction"].grNumber
      ).toBe("GR-301");
      expect(saved3.status).toBe("In Progress");
    });
    unmount();

    // Save a Class 4 record for student-4
    mockRouteParams = {
      pageId: "student-introduction",
      stageId: "preparatory",
      classNumber: "4",
      studentKey: "student-4",
    };
    render(<HpcCommonPage user={adminUser} />);
    await screen.findByRole("heading", { name: "Student Introduction" });
    fireEvent.change(screen.getByLabelText("जन. रजि. नं. (G.R. No.)"), {
      target: { value: "GR-401" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));

    await waitFor(() => {
      expect(
        getHpcRecord("school-1", "2026-2027", 4, "student-4").sections.commonHpc
          .pages["student-introduction"].grNumber
      ).toBe("GR-401");
    });

    expect(getHpcRecords("school-1", "2026-2027")).toHaveLength(4);
    expect(
      getHpcRecord("school-1", "2026-2027", 1, "student-3").sections
        .class1Marker
    ).toBe("keep-class-1");
    expect(
      getHpcRecord("school-1", "2026-2027", 2, "student-3").sections.class2Hpc
        .pages["student-introduction"].introductionText
    ).toBe("keep-class-2");
    expect(
      getHpcRecord("school-1", "2026-2027", 3, "student-3").sections.commonHpc
        .pages["student-introduction"].grNumber
    ).toBe("GR-301");
  });

  it("saves General Information with working/present days and interest checkboxes", async () => {
    mockRouteParams = { ...mockRouteParams, pageId: "general-information" };
    render(<HpcCommonPage user={adminUser} />);
    await screen.findByRole("heading", { name: "General Student Information" });

    fireEvent.change(screen.getByLabelText("June working days"), {
      target: { value: "20" },
    });
    fireEvent.change(screen.getByLabelText("June present days"), {
      target: { value: "18" },
    });
    fireEvent.click(screen.getByLabelText(/वाचन/));
    fireEvent.click(screen.getByRole("button", { name: "Mark Page Complete" }));

    await waitFor(() => {
      const saved = getHpcRecord("school-1", "2026-2027", 3, "student-3");
      expect(saved.commonPageStatuses["general-information"]).toBe("Completed");
      expect(
        saved.sections.commonHpc.pages["general-information"].attendance.June
      ).toEqual({ workingDays: "20", presentDays: "18" });
      expect(
        saved.sections.commonHpc.pages["general-information"].interests.reading
      ).toBe(true);
    });
  });

  it("saves self-assessment, peer 1 & 2 feedback, home resources, and parent questionnaire", async () => {
    mockRouteParams = { ...mockRouteParams, pageId: "self-and-peer-feedback" };
    render(<HpcCommonPage user={adminUser} />);
    await screen.findByText(/मला शाळेत कसे वाटते/i);

    const friendInputs = screen.getAllByLabelText(
      /माझ्या मित्र\/मैत्रिणीचे नाव/i
    );
    fireEvent.change(friendInputs[0], { target: { value: "Abhi" } });
    fireEvent.change(friendInputs[1], { target: { value: "Abhi" } });

    const allYesRadios = screen.getAllByRole("radio", { name: "हो" });
    const expectedCount =
      HPC_COMMON_SCHOOL_FEELING_QUESTIONS.length +
      HPC_COMMON_PEER_FEEDBACK_QUESTIONS.length * 2 +
      HPC_COMMON_PARENT_QUESTIONS.length;
    expect(allYesRadios).toHaveLength(expectedCount);
    allYesRadios.forEach((radio) => fireEvent.click(radio));

    fireEvent.click(screen.getByLabelText(/पुस्तके व नियतकालिके/));
    fireEvent.click(screen.getByLabelText(/वाचन/));
    fireEvent.click(screen.getByRole("button", { name: "Mark Page Complete" }));

    await waitFor(() => {
      const saved = getHpcRecord("school-1", "2026-2027", 3, "student-3");
      expect(saved.commonPageStatuses["self-and-peer-feedback"]).toBe(
        "Completed"
      );
      expect(
        saved.sections.commonHpc.pages["self-and-peer-feedback"].homeResources
          .booksMagazines
      ).toBe(true);
    });
  });

  it("does not copy Class 3 rubric statements into Class 4, 5, or 6 and saves session-wise assessments", async () => {
    mockRouteParams = {
      pageId: "languageR1-term-1",
      stageId: "preparatory",
      classNumber: "4",
      studentKey: "student-4",
    };
    render(<HpcCommonPage user={adminUser} />);
    await screen.findByRole("heading", { name: "Language Education (R1)" });

    expect(
      screen.getByText(/Pending Class 4 Academic Content/i)
    ).toBeTruthy();
    expect(
      screen.queryByText("मदतीने साधे शब्द व छोटी वाक्ये वाचतो व बोलतो.")
    ).toBeNull();

    const capRadios = screen
      .getAllByRole("radio")
      .filter((r) => r.value === "proficient");
    expect(capRadios).toHaveLength(3);
    capRadios.forEach((r) => fireEvent.click(r));

    const selfYesRadios = screen
      .getAllByRole("radio")
      .filter(
        (r) => r.name.includes("languageR1-term-1-self") && r.value === "yes"
      );
    expect(selfYesRadios).toHaveLength(
      HPC_COMMON_SUBJECT_SELF_QUESTIONS.length
    );
    selfYesRadios.forEach((r) => fireEvent.click(r));

    fireEvent.click(screen.getByRole("button", { name: "Mark Page Complete" }));

    await waitFor(() => {
      const saved = getHpcRecord("school-1", "2026-2027", 4, "student-4");
      expect(saved.commonPageStatuses["languageR1-term-1"]).toBe("Completed");
      expect(saved.commonPageStatuses["languageR1-term-2"]).toBeUndefined();
      expect(saved.sectionStatuses.languageR1).toBe("In Progress");
    });
  });

  it("hides stage NCFF credit summary in Classes 3-5 until overall HPC info is completed, and keeps Class 6 pending", async () => {
    // Class 5 before overall HPC info is filled up
    mockRouteParams = {
      pageId: "ncf-credits",
      stageId: "preparatory",
      classNumber: "5",
      studentKey: "student-5",
    };
    const { unmount: unmountIncomplete } = render(
      <HpcCommonPage user={adminUser} />
    );
    await screen.findByRole("heading", {
      name: "HPC Credit and Reference Information",
    });
    expect(screen.queryByText("इयत्ता ५ / ३३")).toBeNull();
    expect(
      screen.getByText(
        /Class 5 NCFF overall earned credits section will be created once all overall HPC card sections are completed/i
      )
    ).toBeTruthy();
    unmountIncomplete();

    // Class 5 once all prior HPC sections are completed
    saveHpcRecord("school-1", {
      studentKey: "student-5",
      studentId: "student-5",
      studentName: "Kabir Deshmukh",
      academicYear: "2026-2027",
      className: "Class 5",
      classNumber: 5,
      division: "B",
      commonPageStatuses: Object.fromEntries(
        HPC_COMMON_PAGE_DEFINITIONS.filter((p) => p.id !== "ncf-credits").map(
          (p) => [p.id, "Completed"]
        )
      ),
    });
    const { unmount } = render(<HpcCommonPage user={adminUser} />);
    await screen.findByRole("heading", {
      name: "HPC Credit and Reference Information",
    });
    expect(screen.getByText("इयत्ता ५ / ३३")).toBeTruthy();
    expect(screen.getAllByText("४.६")).toHaveLength(2);
    unmount();

    // Class 6 pending credit table (does not copy Class 3-5 values)
    mockRouteParams = {
      pageId: "ncf-credits",
      stageId: "middle",
      classNumber: "6",
      studentKey: "student-6",
    };
    render(<HpcCommonPage user={adminUser} />);
    await screen.findByRole("heading", {
      name: "HPC Credit and Reference Information",
    });
    expect(screen.getByText(/Pending Class 6 Credit Values/i)).toBeTruthy();
    expect(screen.queryByText("इयत्ता ३ / ३३")).toBeNull();
  });

  it("saves Academic Year Summary across all 6 subjects and overall performance", async () => {
    mockRouteParams = {
      pageId: "academic-year-summary",
      stageId: "middle",
      classNumber: "6",
      studentKey: "student-6",
    };
    render(<HpcCommonPage user={adminUser} />);
    await screen.findByRole("heading", { name: "Academic Year Summary" });

    const proficientRadios = screen
      .getAllByRole("radio")
      .filter((r) => r.value === "proficient");
    expect(proficientRadios).toHaveLength(
      (HPC_COMMON_SUBJECT_DEFINITIONS.length + 1) * 3
    );
    proficientRadios.forEach((r) => fireEvent.click(r));

    fireEvent.change(
      screen.getByLabelText(/एकूण वार्षिक निरीक्षण नोंद व अभिप्राय/),
      { target: { value: "Class 6 annual progress recorded." } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Mark Page Complete" }));

    await waitFor(() => {
      const saved = getHpcRecord("school-1", "2026-2027", 6, "student-6");
      expect(saved.commonPageStatuses["academic-year-summary"]).toBe(
        "Completed"
      );
    });
  });
});
