export interface PeriodLog {
    id: string;          // Unique identifier
    startDate: string;   // ISO format string (YYYY-MM-DD)
    endDate: string;     // ISO format string (YYYY-MM-DD)
    duration: number;    // Calculated length of period in days
}

export type MoodLevel = 1 | 2 | 3 | 4 | 5; // 1=awful, 5=great
export type FlowLevel = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';

export interface DailyLog {
    date: string;          // ISO format YYYY-MM-DD (used as key)
    isPeriod: boolean;
    flow: FlowLevel;
    mood: MoodLevel | null;
    pain: number | null;       // 1–5
    tiredness: number | null;  // 1–5
    notes: string;
}

export interface UserSettings {
    averageCycleLength: number; // e.g., 28
    averagePeriodDuration: number; // e.g., 5
    notificationsEnabled: boolean;
    notifyDaysBefore: number;   // e.g., 2 days before
}

export interface CycleData {
    logs: PeriodLog[];
    dailyLogs: Record<string, DailyLog>; // keyed by YYYY-MM-DD
    settings: UserSettings;
}

export interface CyclePrediction {
    nextPeriodStart: Date;
    nextPeriodEnd: Date;
    ovulationDate: Date;
    fertileWindowStart: Date;
    fertileWindowEnd: Date;
}
