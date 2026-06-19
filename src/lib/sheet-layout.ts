/** Tab names — row 1 headers, row 2+ data, no merged cells. */

export const TABS = {
  appointments: "appointments",
  patients: "patients",
  prices: "prices",
  faqs: "faqs",
  settings: "settings",
  calls: "calls",
} as const;

/** Header row must match exactly (create these tabs in your Sheet). */
export const HEADERS = {
  appointments: [
    "id",
    "patient_name",
    "phone",
    "date",
    "time",
    "treatment",
    "duration_min",
    "status",
    "notes",
    "reminder_sent",
    "follow_up",
    "date_of_birth",
  ],
  patients: [
    "phone",
    "name",
    "email",
    "language",
    "date_of_birth",
    "last_visit",
    "recall_interval",
    "notes",
  ],
  prices: ["treatment", "price_eur", "duration_min", "covered_by_kasse", "notes"],
  faqs: ["question", "answer", "language", "category"],
  settings: ["key", "value"],
  calls: [
    "call_id",
    "from_number",
    "to_number",
    "direction",
    "started_at",
    "duration_ms",
    "outcome",
    "transcript",
    "metadata_json",
    "client_name",
    "matter_type",
    "callback_status",
  ],
} as const;

export type CallbackStatus = "pending" | "callback" | "no_callback" | "cancelled" | "done";

export type AppointmentStatus = "booked" | "cancelled" | "done";

export type AppointmentRow = {
  id: string;
  patient_name: string;
  phone: string;
  date: string;
  time: string;
  treatment: string;
  duration_min: string;
  status: AppointmentStatus | string;
  notes: string;
  reminder_sent: string;
  follow_up: string;
  date_of_birth: string;
};

export type PatientRow = {
  phone: string;
  name: string;
  email: string;
  language: string;
  date_of_birth: string;
  last_visit: string;
  recall_interval: string;
  notes: string;
};

export type PriceRow = {
  treatment: string;
  price_eur: string;
  duration_min: string;
  covered_by_kasse: string;
  notes: string;
};

export type FaqRow = {
  question: string;
  answer: string;
  language: string;
  category: string;
};
