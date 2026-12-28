import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import StudentCumulativeRecord from "./StudentCumulativeRecord";

jest.mock("html2pdf.js", () => {
  const createWorker = () => {
    const mockPdf = {
      internal: {
        getNumberOfPages: () => 1,
        pageSize: { getWidth: () => 210, getHeight: () => 297 },
      },
      setPage: jest.fn(),
      setFontSize: jest.fn(),
      setTextColor: jest.fn(),
      text: jest.fn(),
    };
    const mockWorker = {};
    mockWorker.set = jest.fn(() => mockWorker);
    mockWorker.from = jest.fn(() => mockWorker);
    mockWorker.toPdf = jest.fn(() => mockWorker);
    mockWorker.get = jest.fn((_, callback) => {
      callback(mockPdf);
      return mockWorker;
    });
    mockWorker.save = jest.fn(() => Promise.resolve());
    return mockWorker;
  };
  return {
    __esModule: true,
    default: jest.fn(createWorker),
    createWorker,
  };
});

const year = (() => {
  const now = new Date();
  const start = now.getMonth() < 5 ? now.getFullYear() - 1 : now.getFullYear();
  return `${start}-${start + 1}`;
})();

const studentData = {
  "18": {
    srNo: "18",
    stdName: "Asha",
    stdFather: "Vijay",
    stdSurname: "Patil",
    registerNo: "ADM-18",
    currentClass: "Class I",
    division: "A",
    gender: "Female",
  },
};

const setupDatabase = (records = null) => {
  global.fetch = jest.fn(async (url, options = {}) => {
    if (options.method === "PUT") {
      return {
        ok: true,
        status: 200,
        json: async () => JSON.parse(options.body),
        headers: { get: () => "null_etag" },
      };
    }
    if (url.includes("/studentData.json")) {
      return { ok: true, status: 200, json: async () => studentData, headers: { get: () => "null_etag" } };
    }
    if (url.includes("/studentCumulativeRecords.json")) {
      return { ok: true, status: 200, json: async () => records, headers: { get: () => "null_etag" } };
    }
    if (url.includes("/schoolData.json")) {
      return { ok: true, status: 200, json: async () => ({ schoolName: "Test School" }), headers: { get: () => "null_etag" } };
    }
    return { ok: true, status: 200, json: async () => null, headers: { get: () => "null_etag" } };
  });
};

const setTeacherSession = () => {
  localStorage.setItem("udiseNumber", "123456");
  localStorage.setItem("userStatus", "teacher-user");
  localStorage.setItem("role", "teacher");
  localStorage.setItem("userName", "Class Teacher");
  localStorage.setItem("language", "English");
  localStorage.setItem("assignedclass", "{}");
  localStorage.setItem("selectedPages", JSON.stringify(["/student-cumulative-record"]));
};

const goToSection = async (sectionName) => {
  const heading = () => screen.queryByRole("heading", { level: 3, name: sectionName });
  for (let step = 0; step < 10 && !heading(); step += 1) {
    fireEvent.click(screen.getByRole("button", { name: /next page/i }));
  }
  expect(heading()).toBeTruthy();
};

beforeEach(() => {
  localStorage.clear();
  setTeacherSession();
  setupDatabase();
  const pdfModule = jest.requireMock("html2pdf.js");
  pdfModule.default.mockImplementation(pdfModule.createWorker);
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("saves teacher-entered data to the selected student's academic-year record", async () => {
  render(<StudentCumulativeRecord />);
  fireEvent.click(await screen.findByRole("button", { name: /continue|edit sanchika/i }));
  await goToSection("Health record");
  fireEvent.change(screen.getByLabelText("Health remarks"), {
    target: { value: "Fit and well" },
  });
  fireEvent.click(screen.getByRole("button", { name: /save as draft/i }));

  await waitFor(() => {
    const write = global.fetch.mock.calls.find(
      ([url, options]) => options?.method === "PUT" && url.includes("/studentCumulativeRecords/")
    );
    expect(write).toBeTruthy();
    expect(write[0]).toContain(`/18/${year}.json`);
    expect(JSON.parse(write[1].body).manual.health.remarks).toBe("Fit and well");
    expect(JSON.parse(write[1].body).audit).toBeTruthy();
  });
});

test("lets teachers fill missing profile details without replacing auto-filled data", async () => {
  render(<StudentCumulativeRecord />);
  fireEvent.click(await screen.findByRole("button", { name: /continue|edit sanchika/i }));
  await goToSection("Personal information");

  expect(screen.getByLabelText("Gender").readOnly).toBe(true);
  expect(screen.getByLabelText("Address").readOnly).toBe(false);
  fireEvent.change(screen.getByLabelText("Address"), {
    target: { value: "Pune, Maharashtra" },
  });
  fireEvent.click(screen.getByRole("button", { name: /save as draft/i }));

  await waitFor(() => {
    const write = global.fetch.mock.calls.find(
      ([url, options]) => options?.method === "PUT" && url.includes("/studentCumulativeRecords/")
    );
    expect(write).toBeTruthy();
    expect(JSON.parse(write[1].body).manual.profile.address).toBe("Pune, Maharashtra");
  });
});

test("requires all sections to be complete before completing a Sanchika", async () => {
  render(<StudentCumulativeRecord />);
  fireEvent.click(await screen.findByRole("button", { name: /continue|edit sanchika/i }));
  await goToSection("Health record");
  fireEvent.change(screen.getByLabelText("Health remarks"), {
    target: { value: "Annual check completed" },
  });
  fireEvent.click(screen.getByRole("button", { name: /save & generate/i }));

  expect(await screen.findByText("Mark every visible section complete before saving the Sanchika as completed.")).toBeTruthy();
  expect(global.fetch.mock.calls.some(
    ([url, options]) => options?.method === "PUT" && url.includes("/studentCumulativeRecords/")
  )).toBe(false);
});

test("does not load student records when the user has no module permission", () => {
  localStorage.setItem("selectedPages", "[]");
  render(<StudentCumulativeRecord />);
  expect(screen.getByText("Access not granted")).toBeTruthy();
  expect(global.fetch).not.toHaveBeenCalled();
});

test("shows an empty state instead of a connection error when the school has no student rows", async () => {
  global.fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => null,
  }));
  render(<StudentCumulativeRecord />);

  expect(await screen.findByText("No students found")).toBeTruthy();
  expect(screen.queryByText(/could not be reached/i)).toBeNull();
});

test("limits teachers to their assigned academic year, class, and division", async () => {
  localStorage.setItem(
    "assignedclass",
    JSON.stringify({
      [year]: {
        "Class II": { division: { B: { 1: "Mathematics" } } },
      },
    })
  );
  render(<StudentCumulativeRecord />);
  expect(await screen.findByText("No students found")).toBeTruthy();
  expect(screen.getByText("0 students")).toBeTruthy();
});

test("allows a headmaster to add remarks and review a completed record", async () => {
  const existing = { status: "completed", manual: { health: { remarks: "Checkup recorded" } } };
  localStorage.setItem("role", "headmaster");
  localStorage.setItem("selectedPages", "[]");
  global.fetch = jest.fn(async (url, options = {}) => {
    if (options.method === "PUT") {
      return { ok: true, status: 200, json: async () => JSON.parse(options.body) };
    }
    if (url.endsWith("/studentData.json")) {
      return { ok: true, status: 200, json: async () => studentData };
    }
    if (url.endsWith("/studentCumulativeRecords.json")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ 18: { [year]: existing } }),
      };
    }
    if (url.endsWith(`/18/${year}.json`)) {
      return { ok: true, status: 200, json: async () => existing };
    }
    return { ok: true, status: 200, json: async () => null };
  });

  render(<StudentCumulativeRecord />);
  fireEvent.click(await screen.findByRole("button", { name: /continue|edit sanchika/i }));
  await goToSection("Annual progress summary");
  fireEvent.change(screen.getByLabelText("Headmaster remarks"), {
    target: { value: "Promote to the next class." },
  });
  fireEvent.click(screen.getByRole("button", { name: /save headmaster remarks/i }));

  await waitFor(() => {
    const write = global.fetch.mock.calls.find(
      ([url, options]) => options?.method === "PUT" && url.includes("/studentCumulativeRecords/")
    );
    expect(write).toBeTruthy();
    expect(JSON.parse(write[1].body).manual.annual.headmasterRemarks).toBe(
      "Promote to the next class."
    );
  });
});

test("does not render summary cards or record status filter and filters by class and division", async () => {
  render(<StudentCumulativeRecord />);
  const classSelect = await screen.findByLabelText("Class");
  await waitFor(() => expect(within(classSelect).getByText("Class I")).toBeTruthy());
  expect(screen.queryByLabelText("Record status")).toBeNull();
  expect(screen.queryByText("Total students")).toBeNull();
  expect(screen.queryByText("Completed records")).toBeNull();
  expect(screen.queryByText("Pending records")).toBeNull();
  expect(screen.queryByText("Updated this year")).toBeNull();

  fireEvent.change(classSelect, { target: { value: "Class I" } });
  fireEvent.change(screen.getByLabelText("Division"), { target: { value: "A" } });
  expect(await screen.findByText("Asha Vijay Patil")).toBeTruthy();
});

test("offers the previous three academic years, classes I-VIII, and divisions A-D", async () => {
  render(<StudentCumulativeRecord />);
  const yearSelect = await screen.findByLabelText("Academic year");
  const classSelect = await screen.findByLabelText("Class");
  const divisionSelect = screen.getByLabelText("Division");
  const startYear = Number(year.split("-")[0]);

  expect(Array.from(yearSelect.options).map((option) => option.value)).toEqual([
    year,
    `${startYear - 1}-${startYear}`,
    `${startYear - 2}-${startYear - 1}`,
  ]);
  expect(Array.from(classSelect.options).map((option) => option.value)).toEqual([
    "",
    "Class I",
    "Class II",
    "Class III",
    "Class IV",
    "Class V",
    "Class VI",
    "Class VII",
    "Class VIII",
  ]);

  fireEvent.change(classSelect, { target: { value: "Class VIII" } });
  expect(Array.from(divisionSelect.options).map((option) => option.value)).toEqual([
    "",
    "A",
    "B",
    "C",
    "D",
  ]);
});

test("pagination sorts all eligible students", async () => {
  const manyStudents = Object.fromEntries(
    Array.from({ length: 12 }, (_, index) => {
      const id = String(index + 1);
      return [id, {
        srNo: id,
        stdName: `Student ${String(index + 1).padStart(2, "0")}`,
        stdFather: "Test",
        registerNo: `ADM-${String(index + 1).padStart(2, "0")}`,
        currentClass: "Class I",
        division: "A",
      }];
    })
  );
  global.fetch = jest.fn(async (url, options = {}) => {
    if (options.method === "PUT") {
      return { ok: true, status: 200, json: async () => JSON.parse(options.body) };
    }
    if (url.includes("/studentData.json")) {
      return { ok: true, status: 200, json: async () => manyStudents };
    }
    return { ok: true, status: 200, json: async () => null };
  });

  render(<StudentCumulativeRecord />);
  const classSelect = await screen.findByLabelText("Class");
  await waitFor(() => expect(within(classSelect).getByText("Class I")).toBeTruthy());
  fireEvent.change(classSelect, { target: { value: "Class I" } });
  fireEvent.change(screen.getByLabelText("Division"), { target: { value: "A" } });
  expect(await screen.findByText("Student 01 Test")).toBeTruthy();
  expect(screen.getByText("Showing 1–10 of 12 students")).toBeTruthy();
  expect(screen.queryByText("Student 12 Test")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(await screen.findByText("Student 12 Test")).toBeTruthy();
});

test("opens an existing yearly record instead of overwriting it during creation", async () => {
  const existing = {
    studentId: "18",
    academicYear: year,
    status: "draft",
    manual: { health: { remarks: "Previously saved" } },
    updatedAt: new Date().toISOString(),
  };
  global.fetch = jest.fn(async (url, options = {}) => {
    if (options.headers?.["X-Firebase-ETag"]) {
      return {
        ok: true,
        status: 200,
        json: async () => existing,
        headers: { get: () => '"test-etag"' },
      };
    }
    if (options.method === "PUT") {
      return { ok: true, status: 200, json: async () => JSON.parse(options.body) };
    }
    if (url.endsWith("/studentData.json")) {
      return { ok: true, status: 200, json: async () => studentData };
    }
    if (url.endsWith("/studentCumulativeRecords.json")) {
      return { ok: true, status: 200, json: async () => ({ 18: { [year]: existing } }) };
    }
    return { ok: true, status: 200, json: async () => null };
  });

  render(<StudentCumulativeRecord />);
  const createButton = await screen.findByRole("button", { name: /create new sanchika/i });
  await waitFor(() => expect(createButton.disabled).toBe(false));
  fireEvent.click(createButton);
  const dialog = await screen.findByRole("dialog", { name: /create new sanchika/i });
  fireEvent.change(within(dialog).getByLabelText("Search existing student"), {
    target: { value: "ADM-18" },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Select" }));
  fireEvent.click(within(dialog).getByRole("button", { name: "Open Existing Record" }));

  expect(await screen.findByText(/existing record was opened/i)).toBeTruthy();
  expect(global.fetch.mock.calls.some(([, options]) => options?.method === "PUT")).toBe(false);
  await goToSection("Health record");
  expect(screen.getByLabelText("Health remarks").value).toBe("Previously saved");
});

test("tracks section completion and validates required personal information", async () => {
  render(<StudentCumulativeRecord />);
  fireEvent.click(await screen.findByRole("button", { name: /continue|edit sanchika/i }));
  fireEvent.click(screen.getByRole("button", { name: /mark section complete/i }));

  await waitFor(() => {
    expect(screen.getByText("1 completed · 9 remaining")).toBeTruthy();
    const write = global.fetch.mock.calls.find(
      ([url, options]) => options?.method === "PUT" && url.includes("/studentCumulativeRecords/")
    );
    expect(write).toBeTruthy();
    expect(JSON.parse(write[1].body).completedSections).toEqual([0]);
    expect(JSON.parse(write[1].body).completion).toBe(10);
  });

  await goToSection("Personal information");
  fireEvent.click(screen.getByRole("button", { name: /mark section complete/i }));
  expect(await screen.findByText("Complete the required information for this section before marking it complete.")).toBeTruthy();
});

test("View Sanchika is read-only while Edit Sanchika allows authorized changes", async () => {
  render(<StudentCumulativeRecord />);
  fireEvent.click(await screen.findByRole("button", { name: /view sanchika/i }));
  await goToSection("Academic performance");
  expect(await screen.findByText("No examination results are available for this academic year.")).toBeTruthy();
  await goToSection("Personal information");
  expect(screen.getByLabelText("Address").readOnly).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: /back to students/i }));
  fireEvent.click(await screen.findByRole("button", { name: /continue|edit sanchika/i }));
  await goToSection("Academic performance");
  expect(await screen.findByText("No examination results are available for this academic year.")).toBeTruthy();
  await goToSection("Personal information");
  expect(screen.getByLabelText("Address").readOnly).toBe(false);
});

test("downloads and prints a Sanchika from dashboard row actions", async () => {
  const printSpy = jest.spyOn(window, "print").mockImplementation(() => {});
  render(<StudentCumulativeRecord />);

  fireEvent.click(await screen.findByRole("button", { name: /download pdf for asha/i }));
  expect(await screen.findByRole("dialog", { name: /student record pdf preview/i })).toBeTruthy();
  expect(await screen.findByText("PDF generated successfully.")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: /close preview/i }));
  fireEvent.click(screen.getByRole("button", { name: /back to students/i }));
  fireEvent.click(await screen.findByRole("button", { name: /print sanchika for asha/i }));
  await waitFor(() => expect(printSpy).toHaveBeenCalled(), { timeout: 1000 });
});

test("saves dynamic government-facility and required-document rows", async () => {
  render(<StudentCumulativeRecord />);
  fireEvent.click(await screen.findByRole("button", { name: /continue|edit sanchika/i }));
  fireEvent.click(screen.getByRole("button", { name: /government facilities/i }));
  fireEvent.click(screen.getByRole("button", { name: /add facility/i }));
  fireEvent.change(screen.getByLabelText("Facility / scheme"), {
    target: { value: "Free textbooks" },
  });
  fireEvent.click(screen.getByRole("button", { name: /required documents/i }));
  fireEvent.click(screen.getByRole("button", { name: /add document/i }));
  fireEvent.change(screen.getByLabelText("Document name"), {
    target: { value: "Birth certificate" },
  });
  fireEvent.click(screen.getByRole("button", { name: /save as draft/i }));

  await waitFor(() => {
    const write = global.fetch.mock.calls.find(
      ([url, options]) => options?.method === "PUT" && url.includes("/studentCumulativeRecords/")
    );
    expect(write).toBeTruthy();
    const manual = JSON.parse(write[1].body).manual;
    expect(manual.governmentFacilities[0].name).toBe("Free textbooks");
    expect(manual.documents[0].name).toBe("Birth certificate");
  });
});
