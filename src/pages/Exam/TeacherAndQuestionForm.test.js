import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import TeacherAndQuestionForm from "./TeacherAndQuestionForm";
import { saveExamTest } from "./testStorage";

jest.mock("./examPrint", () => ({
  downloadQuestionPaperPdf: jest.fn(),
}));

describe("test question options", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("classDiv", JSON.stringify({ "Class I": { A: true } }));
  });

  it("shows four option fields for MCQ and hides them for written questions", () => {
    render(<TeacherAndQuestionForm />);

    expect(screen.getByLabelText("Option A")).toBeTruthy();
    expect(screen.getByLabelText("Option B")).toBeTruthy();
    expect(screen.getByLabelText("Option C")).toBeTruthy();
    expect(screen.getByLabelText("Option D")).toBeTruthy();

    const typeSelect = screen.getByLabelText("Question Type");
    fireEvent.change(typeSelect, { target: { value: "Short Answer" } });
    expect(screen.queryByLabelText("Option A")).toBeNull();

    fireEvent.change(typeSelect, { target: { value: "MCQ" } });
    expect(screen.getByLabelText("Option A")).toBeTruthy();
    expect(screen.getByLabelText("Option D")).toBeTruthy();
  });

  it("shows previous tests for the selected class and division only", async () => {
    localStorage.setItem("udiseNumber", "school-1");
    saveExamTest("school-1", "Class I", "A", "Maths", "Unit Test A", {
      testName: "Unit Test A",
      totalMarks: 20,
    });
    saveExamTest("school-1", "Class I", "B", "Maths", "Unit Test B", {
      testName: "Unit Test B",
      totalMarks: 25,
    });
    saveExamTest("school-1", "Class II", "A", "Maths", "Unit Test II", {
      testName: "Unit Test II",
      totalMarks: 30,
    });

    render(<TeacherAndQuestionForm />);
    fireEvent.change(screen.getByLabelText("Class"), {
      target: { value: "Class I" },
    });
    fireEvent.change(screen.getByLabelText("Division"), {
      target: { value: "A" },
    });

    expect(await screen.findByText("Unit Test A")).toBeTruthy();
    expect(screen.queryByText("Unit Test B")).toBeNull();
    expect(screen.queryByText("Unit Test II")).toBeNull();
  });
});
