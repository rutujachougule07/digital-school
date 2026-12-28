import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { fetchStudentsByClassDivision } from "../Attendance/attendanceService";
import { saveExamTest } from "./testStorage";
import StudentResult from "./StudentResult";

jest.mock("../Attendance/attendanceService", () => {
  const actual = jest.requireActual("../Attendance/attendanceService");
  return {
    ...actual,
    fetchStudentsByClassDivision: jest.fn(),
  };
});

const student = {
  id: "student-1",
  currentClass: "Class I",
  division: "A",
  rollNo: "1",
  stdName: "Ravi",
  stdFather: "Kumar",
  stdSurname: "Patil",
};

const selectClassAndDivision = () => {
  fireEvent.change(screen.getByLabelText("Class"), {
    target: { value: "Class I" },
  });
  fireEvent.change(screen.getByLabelText("Division"), {
    target: { value: "A" },
  });
};

describe("student result entry", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    localStorage.setItem("classDiv", JSON.stringify({ "Class I": { A: true } }));
    fetchStudentsByClassDivision.mockResolvedValue([student]);
  });

  it("shows the selected class roster before a test is available", async () => {
    render(<StudentResult />);
    selectClassAndDivision();

    expect(await screen.findByText("Ravi Kumar Patil")).toBeTruthy();
    expect(screen.getByLabelText("Marks for Ravi Kumar Patil").disabled).toBe(true);
    expect(screen.getByText("Save and select a test to enable marks entry.")).toBeTruthy();
  });

  it("enables marks entry for a saved test in the selected class and division", async () => {
    saveExamTest("school-1", "Class I", "A", "Mathematics", "Unit Test", {
      testName: "Unit Test",
      totalMarks: 20,
      questions: [],
    });

    render(<StudentResult />);
    selectClassAndDivision();

    expect(await screen.findByText("Ravi Kumar Patil")).toBeTruthy();
    expect(screen.getByLabelText("Marks for Ravi Kumar Patil").disabled).toBe(false);
    expect(screen.getByText("20", { selector: "td" })).toBeTruthy();
  });
});
