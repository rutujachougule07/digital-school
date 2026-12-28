import {
  confirmVoiceWrite as sendWriteConfirmation,
  sendVoiceCommand,
  VoiceAiServiceError,
} from "./voiceAiService";

const SUPPORTED_INTENTS = new Set([
  "OPEN_MODULE",
  "GET_ATTENDANCE_SUMMARY",
  "GET_STUDENT_INFORMATION",
  "GET_TEACHER_TIMETABLE",
  "PREPARE_ATTENDANCE_DRAFT",
  "PREPARE_HOMEWORK_DRAFT",
  "PREPARE_LESSON_PLAN_DRAFT",
]);
const READ_INTENTS = new Set([
  "GET_ATTENDANCE_SUMMARY",
  "GET_STUDENT_INFORMATION",
  "GET_TEACHER_TIMETABLE",
]);
const WRITE_INTENTS = new Set([
  "PREPARE_ATTENDANCE_DRAFT",
  "PREPARE_HOMEWORK_DRAFT",
  "PREPARE_LESSON_PLAN_DRAFT",
]);

function validateVoiceCommandResult(result) {
  if (
    !result ||
    result.ok !== true ||
    !SUPPORTED_INTENTS.has(result.intent) ||
    typeof result.arguments !== "object" ||
    result.arguments === null ||
    typeof result.route !== "string" ||
    typeof result.clarificationNeeded !== "boolean" ||
    !Array.isArray(result.missingFields) ||
    (READ_INTENTS.has(result.intent) &&
      (!result.data || typeof result.data !== "object")) ||
    (WRITE_INTENTS.has(result.intent) &&
      result.execution === "awaiting_confirmation" &&
      (typeof result.confirmationToken !== "string" ||
        !result.data?.preview)) ||
    (WRITE_INTENTS.has(result.intent) &&
      result.execution === "write_completed" &&
      result.data?.confirmed !== true)
  ) {
    throw new VoiceAiServiceError(
      "The secure assistant returned an invalid command result.",
      { code: "INVALID_RESPONSE" }
    );
  }
  return result;
}

export async function executeVoiceCommand(instruction, options) {
  return validateVoiceCommandResult(
    await sendVoiceCommand(instruction, options)
  );
}

export async function confirmVoiceWrite(confirmationToken, options) {
  return validateVoiceCommandResult(
    await sendWriteConfirmation(confirmationToken, options)
  );
}

export { validateVoiceCommandResult };
