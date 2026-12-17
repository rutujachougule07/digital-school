import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import AptitudeTest from "./AptitudeTest";
import { downloadQuestionPaperPdf } from "./examPrint";
import { getAptitudeTests } from "./aptitudeStorage";

jest.mock("./examPrint", () => ({
  downloadQuestionPaperPdf: jest.fn(),
}));

describe("career guidance aptitude test", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    downloadQuestionPaperPdf.mockClear();
  });

  it("creates an MCQ test with four options and downloads it as a PDF", () => {
    render(<AptitudeTest />);

    fireEvent.change(screen.getByLabelText("Test Name"), {
      target: { value: "Career Interests" },
    });
    fireEvent.change(screen.getByLabelText("Question"), {
      target: { value: "Which activity do you enjoy most?" },
    });
    fireEvent.change(screen.getByLabelText("Aptitude Category"), {
      target: { value: "logicalReasoning" },
    });
    fireEvent.change(screen.getByLabelText("Marks"), {
      target: { value: "2" },
    });
    ["A", "B", "C", "D"].forEach((option) => {
      fireEvent.change(screen.getByLabelText(`Option ${option}`), {
        target: { value: `Choice ${option}` },
      });
    });
    fireEvent.click(screen.getByText("Add Question"));
    fireEvent.click(screen.getByText("Save Test for Reports"));
    fireEvent.click(screen.getByText("Download Aptitude Test PDF"));

    expect(getAptitudeTests("school-1")).toHaveLength(1);
    expect(downloadQuestionPaperPdf).toHaveBeenCalledTimes(1);
    expect(downloadQuestionPaperPdf.mock.calls[0][0]).toMatchObject({
      testName: "Career Interests",
      subject: "Career Guidance",
      totalMarks: 2,
      questions: [
        {
          type: "MCQ",
          category: "logicalReasoning",
          options: ["Choice A", "Choice B", "Choice C", "Choice D"],
        },
      ],
    });
  });
});
