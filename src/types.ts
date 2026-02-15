export interface PrecipitationEntry {
  time: Date;
  timeStr: string; // "HH:MM" for display
  mm: number;
}

export interface DryWindow {
  start: Date;
  startStr: string;
  end: Date;
  endStr: string;
  durationMinutes: number;
}

export interface Env {
  TWIST_WEBHOOK_URL: string;
  LATITUDE: string;
  LONGITUDE: string;
  COMMUTE_MINUTES: string;
}
