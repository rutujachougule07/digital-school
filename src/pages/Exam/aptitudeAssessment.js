export const APTITUDE_CATEGORIES = [
  {
    id: "logicalReasoning",
    name: "Logical Reasoning",
    strength: "Strong logical reasoning",
    suggestion: "Practice multi-step logic puzzles and explain the reasoning behind each answer.",
  },
  {
    id: "numericalAbility",
    name: "Numerical Ability",
    strength: "Good numerical problem-solving",
    suggestion: "Build speed with estimation, number patterns, and applied arithmetic practice.",
  },
  {
    id: "verbalAbility",
    name: "Verbal Ability",
    strength: "Strong verbal reasoning",
    suggestion: "Develop vocabulary and communication by reading regularly and summarizing ideas.",
  },
  {
    id: "analyticalThinking",
    name: "Analytical Thinking",
    strength: "Good analytical thinking",
    suggestion: "Practice comparing evidence, identifying patterns, and explaining conclusions.",
  },
  {
    id: "spatialAbility",
    name: "Spatial Ability",
    strength: "Good spatial reasoning",
    suggestion: "Use diagrams, maps, model-building, and visual puzzles to strengthen spatial skills.",
  },
  {
    id: "technicalAptitude",
    name: "Technical Aptitude",
    strength: "Strong technical aptitude",
    suggestion: "Explore guided hands-on projects and learn how everyday systems and tools work.",
  },
];

const PERFORMANCE_LEVELS = [
  { minimum: 85, label: "Excellent" },
  { minimum: 70, label: "Very Good" },
  { minimum: 55, label: "Good" },
  { minimum: 40, label: "Average" },
  { minimum: 0, label: "Needs Improvement" },
];

const CAREER_PATHS = [
  {
    title: "Software Developer",
    categoryIds: ["logicalReasoning", "analyticalThinking", "technicalAptitude"],
    skills: ["Problem solving", "Logical reasoning", "Programming fundamentals"],
    explanation: "This path uses structured reasoning and technical problem-solving.",
  },
  {
    title: "Data Analyst",
    categoryIds: ["numericalAbility", "analyticalThinking", "logicalReasoning"],
    skills: ["Numeracy", "Data interpretation", "Analytical thinking"],
    explanation: "This path involves interpreting numerical information and finding patterns.",
  },
  {
    title: "Business Analyst",
    categoryIds: ["analyticalThinking", "verbalAbility", "logicalReasoning"],
    skills: ["Analysis", "Clear communication", "Structured problem solving"],
    explanation: "This path combines analysis with explaining needs and findings.",
  },
  {
    title: "UI/UX Designer",
    categoryIds: ["spatialAbility", "analyticalThinking", "verbalAbility"],
    skills: ["Visual thinking", "User-focused analysis", "Communication"],
    explanation: "This path combines visual thinking with understanding how people use products.",
  },
  {
    title: "IT Support Specialist",
    categoryIds: ["technicalAptitude", "logicalReasoning", "verbalAbility"],
    skills: ["Technical troubleshooting", "Logical diagnosis", "Helpful communication"],
    explanation: "This path uses technical troubleshooting and clear user support.",
  },
  {
    title: "Research Analyst",
    categoryIds: ["analyticalThinking", "numericalAbility", "verbalAbility"],
    skills: ["Evidence analysis", "Numeracy", "Research communication"],
    explanation: "This path involves evaluating evidence and communicating findings.",
  },
  {
    title: "Project Manager",
    categoryIds: ["verbalAbility", "analyticalThinking", "numericalAbility"],
    skills: ["Communication", "Planning", "Progress analysis"],
    explanation: "This path uses communication and analysis to coordinate work toward goals.",
  },
];

export const classifyAptitudePerformance = (percentage) => {
  if (!Number.isFinite(Number(percentage))) return "Not assessed";
  return PERFORMANCE_LEVELS.find((level) => percentage >= level.minimum)?.label ||
    "Needs Improvement";
};

export const isCategoryScoredTest = (test) =>
  Array.isArray(test?.questions) &&
  test.questions.length > 0 &&
  test.questions.every((question) =>
    APTITUDE_CATEGORIES.some((category) => category.id === question.category)
  );

export const getCategoryMaximums = (test) => {
  const maximums = Object.fromEntries(
    APTITUDE_CATEGORIES.map((category) => [category.id, 0])
  );

  (test?.questions || []).forEach((question) => {
    if (maximums[question.category] === undefined) return;
    const marks = Number(question.marks);
    if (Number.isFinite(marks) && marks > 0) {
      maximums[question.category] += marks;
    }
  });

  return maximums;
};

export const calculateAptitudeAssessment = ({
  test,
  categoryMarks = {},
  overallMarks,
}) => {
  const testMaximum = Number(
    test?.totalMarks ||
      (test?.questions || []).reduce(
        (total, question) => total + (Number(question.marks) || 0),
        0
      )
  );

  if (!Number.isFinite(testMaximum) || testMaximum <= 0) {
    throw new Error("The selected test does not have a valid total mark value.");
  }

  const categoryMaximums = getCategoryMaximums(test);
  const categoryScored = isCategoryScoredTest(test);
  const categoryScores = APTITUDE_CATEGORIES.map((category) => {
    const maximum = categoryScored ? categoryMaximums[category.id] : 0;
    if (!maximum) {
      return {
        ...category,
        obtainedMarks: null,
        maximumMarks: 0,
        percentage: null,
        performanceLevel: "Not assessed",
      };
    }

    const rawMarks = categoryMarks[category.id];
    if (rawMarks === undefined || rawMarks === "") {
      throw new Error(`Enter the score for ${category.name}.`);
    }

    const obtained = Number(rawMarks);
    if (!Number.isFinite(obtained) || obtained < 0 || obtained > maximum) {
      throw new Error(`${category.name} marks must be between 0 and ${maximum}.`);
    }

    const percentage = Number(((obtained / maximum) * 100).toFixed(2));
    return {
      ...category,
      obtainedMarks: obtained,
      maximumMarks: maximum,
      percentage,
      performanceLevel: classifyAptitudePerformance(percentage),
    };
  });

  let maximumMarks = testMaximum;
  let obtainedMarks;
  if (categoryScored) {
    maximumMarks = categoryScores.reduce(
      (total, score) => total + score.maximumMarks,
      0
    );
    if (Math.abs(maximumMarks - testMaximum) > 0.000001) {
      throw new Error(
        "The categorized question marks do not match the test total. Update the test categories before reporting."
      );
    }
    maximumMarks = testMaximum;
    obtainedMarks = categoryScores.reduce(
      (total, score) => total + (score.obtainedMarks || 0),
      0
    );
  } else {
    if (overallMarks === undefined || overallMarks === "") {
      throw new Error("Enter the student's total marks achieved.");
    }
    obtainedMarks = Number(overallMarks);
    if (
      !Number.isFinite(obtainedMarks) ||
      obtainedMarks < 0 ||
      obtainedMarks > maximumMarks
    ) {
      throw new Error(`Marks must be between 0 and ${maximumMarks}.`);
    }
  }

  const overallPercentage = Number(
    ((obtainedMarks / maximumMarks) * 100).toFixed(2)
  );

  return {
    obtainedMarks,
    maximumMarks,
    percentage: overallPercentage,
    performanceLevel: classifyAptitudePerformance(overallPercentage),
    categoryScores,
    categoryScored,
  };
};

export const buildAptitudeInsights = (categoryScores) => {
  const assessed = categoryScores.filter((score) => score.percentage !== null);
  const strongest = [...assessed]
    .filter((score) => score.percentage >= 70)
    .sort((a, b) => b.percentage - a.percentage);
  const improvementAreas = [...assessed]
    .filter((score) => score.percentage < 70)
    .sort((a, b) => a.percentage - b.percentage);

  const recommendations = CAREER_PATHS.map((career) => {
    const matchedScores = assessed.filter((score) =>
      career.categoryIds.includes(score.id)
    );
    const hasStrongMatch = matchedScores.some((score) => score.percentage >= 70);
    if (!hasStrongMatch) return null;

    const matchPercentage = Number(
      (
        matchedScores.reduce((total, score) => total + score.percentage, 0) /
        matchedScores.length
      ).toFixed(2)
    );

    return {
      ...career,
      matchPercentage,
      matchingAreas: matchedScores
        .filter((score) => score.percentage >= 70)
        .map((score) => score.name),
    };
  })
    .filter(Boolean)
    .sort((a, b) => b.matchPercentage - a.matchPercentage)
    .slice(0, 3);

  return {
    strengths: strongest.slice(0, 3).map((score) => ({
      category: score.name,
      message: `${score.strength} (${score.percentage}%).`,
    })),
    improvementAreas: improvementAreas.slice(0, 3).map((score) => ({
      category: score.name,
      message: score.suggestion,
      percentage: score.percentage,
    })),
    recommendations,
    assessedCategoryCount: assessed.length,
  };
};
