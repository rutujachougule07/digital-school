const getStorageKey = (udiseNumber) =>
  `digitalSchoolExamTests:${udiseNumber || "default"}`;

const getGroupKey = (className, division, subject) =>
  `${className}&&${division}&&${subject}`;

const getResultsStorageKey = (udiseNumber) =>
  `digitalSchoolExamResults:${udiseNumber || "default"}`;

const getResultGroupKey = (className, division, subject, testName) =>
  `${className}&&${division}&&${subject}&&${testName}`;

export const readExamTests = (udiseNumber) => {
  const storedTests = localStorage.getItem(getStorageKey(udiseNumber));
  if (!storedTests) {
    return {};
  }

  const parsedTests = JSON.parse(storedTests);
  if (!parsedTests || typeof parsedTests !== "object" || Array.isArray(parsedTests)) {
    throw new Error("Stored exam tests have an invalid format.");
  }

  return parsedTests;
};

export const saveExamTest = (
  udiseNumber,
  className,
  division,
  subject,
  testName,
  testData,
  previousTestName = ""
) => {
  const examTests = readExamTests(udiseNumber);
  const groupKey = getGroupKey(className, division, subject);
  const existingGroup = examTests[groupKey];
  const existingTests =
    existingGroup && typeof existingGroup === "object" && existingGroup.tests
      ? existingGroup.tests
      : {};

  if (previousTestName && previousTestName !== testName) {
    delete existingTests[previousTestName];
  }

  examTests[groupKey] = {
    ...(existingGroup || {}),
    tests: {
      ...existingTests,
      [testName]: testData,
    },
  };

  localStorage.setItem(
    getStorageKey(udiseNumber),
    JSON.stringify(examTests)
  );
};

export const getExamTest = (
  udiseNumber,
  className,
  division,
  subject,
  testName
) => getExamTestGroup(udiseNumber, className, division, subject)[testName] || null;

export const getExamTestGroup = (
  udiseNumber,
  className,
  division,
  subject
) => {
  const examTests = readExamTests(udiseNumber);
  const group = examTests[getGroupKey(className, division, subject)];
  return group && group.tests && typeof group.tests === "object"
    ? group.tests
    : {};
};

export const getExamTestsForClassDivision = (udiseNumber, className, division) => {
  const examTests = readExamTests(udiseNumber);
  const groupPrefix = `${className}&&${division}&&`;

  return Object.entries(examTests).flatMap(([groupKey, group]) => {
    if (!groupKey.startsWith(groupPrefix) || !group || !group.tests) {
      return [];
    }

    const subject = groupKey.slice(groupPrefix.length);
    return Object.entries(group.tests).map(([testName, test]) => ({
      ...test,
      testName: test.testName || testName,
      className: test.className || className,
      division: test.division || division,
      subject: test.subject || subject,
      storageKey: testName,
    }));
  });
};

export const getAllExamTests = (udiseNumber) => {
  const examTests = readExamTests(udiseNumber);

  return Object.entries(examTests).flatMap(([groupKey, group]) => {
    if (!group || !group.tests) return [];
    const [className, division, ...subjectParts] = groupKey.split("&&");
    const subject = subjectParts.join("&&");

    return Object.entries(group.tests).map(([testName, test]) => ({
      ...test,
      testName: test.testName || testName,
      className: test.className || className,
      division: test.division || division,
      subject: test.subject || subject,
      storageKey: testName,
    }));
  });
};

export const deleteExamTest = (
  udiseNumber,
  className,
  division,
  subject,
  testName
) => {
  const examTests = readExamTests(udiseNumber);
  const groupKey = getGroupKey(className, division, subject);
  const group = examTests[groupKey];
  if (!group || !group.tests || !group.tests[testName]) {
    return;
  }

  delete group.tests[testName];
  if (Object.keys(group.tests).length === 0) {
    delete examTests[groupKey];
  }

  localStorage.setItem(
    getStorageKey(udiseNumber),
    JSON.stringify(examTests)
  );
};

export const getExamSubjects = (udiseNumber, className, division) => {
  const examTests = readExamTests(udiseNumber);
  const groupPrefix = `${className}&&${division}&&`;

  return Object.entries(examTests)
    .filter(([groupKey, group]) => {
      return (
        groupKey.startsWith(groupPrefix) &&
        group &&
        group.tests &&
        typeof group.tests === "object" &&
        Object.keys(group.tests).length > 0
      );
    })
    .map(([groupKey]) => groupKey.slice(groupPrefix.length));
};

export const getExamResults = (udiseNumber, className, division, subject, testName) => {
  const storedResults = localStorage.getItem(getResultsStorageKey(udiseNumber));
  if (!storedResults) {
    return {};
  }

  const resultData = JSON.parse(storedResults);
  if (!resultData || typeof resultData !== "object" || Array.isArray(resultData)) {
    throw new Error("Stored exam results have an invalid format.");
  }

  return resultData[getResultGroupKey(className, division, subject, testName)] || {};
};

export const saveExamResults = (
  udiseNumber,
  className,
  division,
  subject,
  testName,
  results
) => {
  const storageKey = getResultsStorageKey(udiseNumber);
  const storedResults = localStorage.getItem(storageKey);
  const resultData = storedResults ? JSON.parse(storedResults) : {};
  if (!resultData || typeof resultData !== "object" || Array.isArray(resultData)) {
    throw new Error("Stored exam results have an invalid format.");
  }

  resultData[getResultGroupKey(className, division, subject, testName)] = results;
  localStorage.setItem(storageKey, JSON.stringify(resultData));
};

export const deleteExamResults = (
  udiseNumber,
  className,
  division,
  subject,
  testName
) => {
  const storageKey = getResultsStorageKey(udiseNumber);
  const storedResults = localStorage.getItem(storageKey);
  if (!storedResults) return;

  const resultData = JSON.parse(storedResults);
  delete resultData[getResultGroupKey(className, division, subject, testName)];
  localStorage.setItem(storageKey, JSON.stringify(resultData));
};
