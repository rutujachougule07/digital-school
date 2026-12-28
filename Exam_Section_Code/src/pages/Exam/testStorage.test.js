import {
  getExamResults,
  getExamSubjects,
  getExamTestGroup,
  getExamTestsForClassDivision,
  saveExamResults,
  saveExamTest,
} from "./testStorage";

describe("exam test storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows saved subjects for the matching class and division", () => {
    const savedTest = {
      teacherName: "A. Teacher",
      questions: [{ question: "Question 1" }],
    };

    saveExamTest("school-1", "Class I", "A", "Mathematics", "Unit 1", savedTest);
    saveExamTest("school-1", "Class I", "B", "Science", "Unit 1", savedTest);
    saveExamTest("school-2", "Class I", "A", "English", "Unit 1", savedTest);

    expect(getExamSubjects("school-1", "Class I", "A")).toEqual([
      "Mathematics",
    ]);
    expect(
      getExamTestGroup("school-1", "Class I", "A", "Mathematics")
    ).toEqual({ "Unit 1": savedTest });
    expect(
      getExamTestsForClassDivision("school-1", "Class I", "A")
    ).toEqual([
      {
        ...savedTest,
        testName: "Unit 1",
        className: "Class I",
        division: "A",
        subject: "Mathematics",
        storageKey: "Unit 1",
      },
    ]);
  });

  it("saves one editable result record per student and test", () => {
    const marks = {
      studentId: {
        studentName: "Student One",
        totalMarks: 20,
        obtainedMarks: 17,
      },
    };

    saveExamResults(
      "school-1",
      "Class I",
      "A",
      "Mathematics",
      "Unit 1",
      marks
    );
    expect(
      getExamResults("school-1", "Class I", "A", "Mathematics", "Unit 1")
    ).toEqual(marks);
    expect(
      getExamResults("school-1", "Class I", "B", "Mathematics", "Unit 1")
    ).toEqual({});
  });
});
