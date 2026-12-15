import { STUDENT_ID } from '../config/appConfig'

/** Builds an ID like CX-2026-0001 from a year and a sequence number. */
export const formatStudentId = (year, sequence) =>
  `${STUDENT_ID.prefix}-${year}-${String(sequence).padStart(STUDENT_ID.sequenceLength, '0')}`
