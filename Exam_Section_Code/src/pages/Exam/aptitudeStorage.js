const getStorageKey = (udiseNumber) =>
  `digitalSchoolAptitudeTests:${udiseNumber || "default"}`;
const getReportsStorageKey = (udiseNumber) =>
  `digitalSchoolAptitudeReports:${udiseNumber || "default"}`;

export const getAptitudeTests = (udiseNumber) => {
  const storedTests = localStorage.getItem(getStorageKey(udiseNumber));
  if (!storedTests) return [];

  const tests = JSON.parse(storedTests);
  if (!Array.isArray(tests)) {
    throw new Error("Stored aptitude tests have an invalid format.");
  }
  return tests;
};

export const saveAptitudeTest = (udiseNumber, test) => {
  if (!test || !test.testName || !Array.isArray(test.questions)) {
    throw new Error("Aptitude test details are incomplete.");
  }

  const tests = getAptitudeTests(udiseNumber);
  const existingIndex = tests.findIndex(
    (savedTest) => savedTest.testName === test.testName
  );
  const existingTest = existingIndex >= 0 ? tests[existingIndex] : null;
  const savedTest = {
    ...test,
    createdAt: existingTest?.createdAt || test.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    tests[existingIndex] = savedTest;
  } else {
    tests.push(savedTest);
  }

  localStorage.setItem(getStorageKey(udiseNumber), JSON.stringify(tests));
  return savedTest;
};

export const getAptitudeReports = (udiseNumber) => {
  const storedReports = localStorage.getItem(getReportsStorageKey(udiseNumber));
  if (!storedReports) return [];

  const reports = JSON.parse(storedReports);
  if (!Array.isArray(reports)) {
    throw new Error("Stored aptitude reports have an invalid format.");
  }
  return reports;
};

export const saveAptitudeReport = (udiseNumber, report) => {
  if (!report || !report.reportId || !report.studentKey || !report.assessment) {
    throw new Error("Aptitude report details are incomplete.");
  }

  const reports = getAptitudeReports(udiseNumber);
  const existingIndex = reports.findIndex(
    (savedReport) => savedReport.reportId === report.reportId
  );
  if (existingIndex >= 0) {
    reports[existingIndex] = report;
  } else {
    reports.push(report);
  }

  localStorage.setItem(getReportsStorageKey(udiseNumber), JSON.stringify(reports));
  return report;
};
