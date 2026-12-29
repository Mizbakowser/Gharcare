export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function removeFromStorage(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore gracefully
  }
}

export const STORAGE_KEYS = {
  summary: 'gharcare_active_summary_v1',
  checkedTasks: 'gharcare_checked_tasks_v1',
  checkedShift: 'gharcare_checked_shift_v1',
  notes: 'gharcare_caregiver_notes_v1',
  contacts: 'gharcare_contacts_v1',
  doctorQuestions: 'gharcare_doctor_questions_v1',
  quizScore: 'gharcare_quiz_score_v1',
  textScale: 'gharcare_text_scale_v1',
  language: 'gharcare_language_v1',
} as const;
