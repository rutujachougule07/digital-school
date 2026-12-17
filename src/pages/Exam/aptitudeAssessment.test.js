import {
  buildAptitudeInsights,
  calculateAptitudeAssessment,
  classifyAptitudePerformance,
  isCategoryScoredTest,
} from "./aptitudeAssessment";

const categorizedTest = {
  totalMarks: 10,
  questions: [
    { category: "logicalReasoning", marks: 4 },
    { category: "logicalReasoning", marks: 1 },
    { category: "numericalAbility", marks: 5 },
  ],
};

describe("aptitude assessment scoring", () => {
  it("calculates category and overall percentages from marked questions", () => {
    expect(isCategoryScoredTest(categorizedTest)).toBe(true);
    const assessment = calculateAptitudeAssessment({
      test: categorizedTest,
      categoryMarks: { logicalReasoning: "4", numericalAbility: "3" },
    });
    expect(assessment).toMatchObject({
      obtainedMarks: 7,
      maximumMarks: 10,
      percentage: 70,
      performanceLevel: "Very Good",
      categoryScored: true,
    });
    expect(assessment.categoryScores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "logicalReasoning",
          obtainedMarks: 4,
          maximumMarks: 5,
          percentage: 80,
        }),
        expect.objectContaining({
          id: "numericalAbility",
          obtainedMarks: 3,
          maximumMarks: 5,
          percentage: 60,
        }),
      ])
    );
  });

  it("rejects category marks above their actual maximum", () => {
    expect(() =>
      calculateAptitudeAssessment({
        test: categorizedTest,
        categoryMarks: { logicalReasoning: "6", numericalAbility: "3" },
      })
    ).toThrow("Logical Reasoning marks must be between 0 and 5.");
  });

  it("classifies overall scores and only recommends from measured strengths", () => {
    expect(classifyAptitudePerformance(90)).toBe("Excellent");
    const insights = buildAptitudeInsights(
      calculateAptitudeAssessment({
        test: categorizedTest,
        categoryMarks: { logicalReasoning: "5", numericalAbility: "1" },
      }).categoryScores
    );

    expect(insights.strengths[0].category).toBe("Logical Reasoning");
    expect(insights.improvementAreas[0].category).toBe("Numerical Ability");
    expect(insights.recommendations.length).toBeGreaterThan(0);
    expect(
      insights.recommendations.every((career) =>
        career.matchingAreas.includes("Logical Reasoning")
      )
    ).toBe(true);
  });

  it("keeps legacy tests overall-only rather than inventing category scores", () => {
    const assessment = calculateAptitudeAssessment({
      test: { totalMarks: 10, questions: [{ marks: 10 }] },
      overallMarks: "8",
    });

    expect(assessment).toMatchObject({
      obtainedMarks: 8,
      maximumMarks: 10,
      percentage: 80,
      categoryScored: false,
    });
    expect(assessment.categoryScores.every((score) => score.percentage === null)).toBe(true);
  });
});
