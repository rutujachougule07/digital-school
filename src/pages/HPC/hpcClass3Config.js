import {
  getHpcCommonTemplate as _getHpcCommonTemplate,
  getHpcCommonTemplateKey as _getHpcCommonTemplateKey,
  saveHpcCommonTemplate as _saveHpcCommonTemplate,
  buildHpcCommonPages as _buildHpcCommonPages,
} from "./hpcClass3To6Config";

export {
  HPC_COMMON_PAGE_COUNT as HPC_CLASS3_PAGE_COUNT,
  HPC_CLASS3_TEMPLATE_KEY_PREFIX,
  HPC_COMMON_MONTHS as HPC_CLASS3_MONTHS,
  HPC_COMMON_CAPABILITIES as HPC_CLASS3_CAPABILITIES,
  HPC_COMMON_LEVELS as HPC_CLASS3_LEVELS,
  HPC_COMMON_INTEREST_OPTIONS as HPC_CLASS3_INTEREST_OPTIONS,
  HPC_COMMON_FOUR_SCALE as HPC_CLASS3_FOUR_SCALE,
  HPC_COMMON_SCHOOL_FEELING_QUESTIONS as HPC_CLASS3_SCHOOL_FEELING_QUESTIONS,
  HPC_COMMON_PEER_FEEDBACK_QUESTIONS as HPC_CLASS3_PEER_FEEDBACK_QUESTIONS,
  HPC_COMMON_HOME_RESOURCES as HPC_CLASS3_HOME_RESOURCES,
  HPC_COMMON_PARENT_QUESTIONS as HPC_CLASS3_PARENT_QUESTIONS,
  HPC_COMMON_SUPPORT_AREAS as HPC_CLASS3_SUPPORT_AREAS,
  HPC_COMMON_SUBJECT_SELF_SCALE as HPC_CLASS3_SUBJECT_SELF_SCALE,
  HPC_COMMON_SUBJECT_SELF_QUESTIONS as HPC_CLASS3_SUBJECT_SELF_QUESTIONS,
  HPC_CLASS3_SUBJECTS,
  HPC_CLASS3_STAGE_CREDIT_REFERENCE,
  HPC_CLASS3_SUBJECT_CREDIT_TABLE,
  HPC_COMMON_PROFILE_SECTIONS as HPC_CLASS3_PROFILE_SECTIONS,
  HPC_COMMON_PAGE_DEFINITIONS as HPC_CLASS3_PAGE_DEFINITIONS,
  createBlankHpcCommonTemplate as createBlankHpcClass3Template,
  getHpcCommonPage as getHpcClass3Page,
  getHpcCommonSubject as getHpcClass3Subject,
  calculateAttendanceTotals,
  getHpcCommonSubjectSummary as getHpcClass3SubjectSummary,
  getHpcCommonOverallDistribution as getHpcClass3OverallDistribution,
  isHpcCommonPageComplete as isHpcClass3PageComplete,
  getHpcCommonPageStatus as getHpcClass3PageStatus,
  getHpcCommonProfileStatuses as getHpcClass3ProfileStatuses,
} from "./hpcClass3To6Config";

export const getHpcClass3TemplateKey = (udiseNumber, academicYear) =>
  _getHpcCommonTemplateKey(udiseNumber, academicYear, 3);

export const getHpcClass3Template = (udiseNumber, academicYear) =>
  _getHpcCommonTemplate(udiseNumber, academicYear, 3);

export const saveHpcClass3Template = (udiseNumber, academicYear, template) =>
  _saveHpcCommonTemplate(udiseNumber, academicYear, 3, template);

export const buildHpcClass3Pages = (record, template) =>
  _buildHpcCommonPages(record, template, 3);
