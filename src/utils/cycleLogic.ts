import { addDays, differenceInDays, parseISO, startOfDay, isBefore, format } from 'date-fns';
import type { PeriodLog, UserSettings, CyclePrediction, DailyLog } from '../types';

/**
 * Derives structured PeriodLog entries from DailyLog records.
 * Groups consecutive isPeriod=true days into periods and calculates real duration.
 */
export const derivePeriodLogsFromDailyLogs = (dailyLogs: Record<string, DailyLog>): PeriodLog[] => {
    const periodDays = Object.values(dailyLogs)
        .filter(l => l.isPeriod)
        .map(l => l.date)
        .sort(); // ascending

    if (periodDays.length === 0) return [];

    const groups: PeriodLog[] = [];
    let groupStart = periodDays[0];
    let groupEnd = periodDays[0];
    let idCounter = 0;

    for (let i = 1; i < periodDays.length; i++) {
        const prev = parseISO(periodDays[i - 1]);
        const curr = parseISO(periodDays[i]);
        const gap = differenceInDays(curr, prev);

        if (gap <= 2) {
            // Same period (allow 1-day gap for spotting irregularity)
            groupEnd = periodDays[i];
        } else {
            // New period started
            const realDuration = differenceInDays(parseISO(groupEnd), parseISO(groupStart)) + 1;
            groups.push({
                id: `derived-${idCounter++}`,
                startDate: groupStart,
                endDate: groupEnd,
                duration: realDuration,
            });
            groupStart = periodDays[i];
            groupEnd = periodDays[i];
        }
    }

    // Push final group
    const realDuration = differenceInDays(parseISO(groupEnd), parseISO(groupStart)) + 1;
    groups.push({
        id: `derived-${idCounter++}`,
        startDate: groupStart,
        endDate: groupEnd,
        duration: realDuration,
    });

    return groups;
};

/**
 * Returns a merged, deduplicated list of period logs from both stored logs and daily logs.
 * DailyLog-derived entries take precedence for a given date range.
 */
export const getMergedPeriodLogs = (storedLogs: PeriodLog[], dailyLogs: Record<string, DailyLog>): PeriodLog[] => {
    const derived = derivePeriodLogsFromDailyLogs(dailyLogs);
    if (derived.length > 0) return derived; // DailyLogs are source of truth
    return storedLogs;
};

/**
 * Predicts the next cycle events based on the most recent period log and user settings.
 */
export const predictNextCycle = (
    latestLog: PeriodLog | null,
    settings: UserSettings
): CyclePrediction | null => {
    if (!latestLog) return null;

    const startDate = startOfDay(parseISO(latestLog.startDate));

    // Calculate next period
    const nextPeriodStart = addDays(startDate, settings.averageCycleLength);
    const nextPeriodEnd = addDays(nextPeriodStart, settings.averagePeriodDuration - 1);

    // Ovulation is roughly 14 days before the NEXT period starts
    const ovulationDate = addDays(nextPeriodStart, -14);

    // Fertile window is typically 5 days before ovulation + ovulation day
    const fertileWindowStart = addDays(ovulationDate, -5);
    const fertileWindowEnd = addDays(ovulationDate, 1);

    return {
        nextPeriodStart,
        nextPeriodEnd,
        ovulationDate,
        fertileWindowStart,
        fertileWindowEnd
    };
};

/**
 * Recalculates user averages based on their history to provide adaptive predictions.
 */
export const calculateAverages = (logs: PeriodLog[]): { avgCycleLength: number, avgDuration: number } => {
    if (logs.length === 0) {
        return { avgCycleLength: 28, avgDuration: 5 };
    }

    if (logs.length === 1) {
        return {
            avgCycleLength: 28,
            avgDuration: logs[0].duration || 5
        };
    }

    // Sort logs by newest first to analyze recent history
    const sortedLogs = [...logs].sort((a, b) =>
        isBefore(parseISO(a.startDate), parseISO(b.startDate)) ? 1 : -1
    );

    let totalCycleDays = 0;
    let validCyclesCount = 0;
    let totalDuration = 0;

    for (let i = 0; i < sortedLogs.length; i++) {
        totalDuration += sortedLogs[i].duration; // Now using real derived duration

        // Calculate cycle length as difference between consecutive start dates
        if (i < sortedLogs.length - 1) {
            const currentStart = startOfDay(parseISO(sortedLogs[i].startDate));
            const previousStart = startOfDay(parseISO(sortedLogs[i + 1].startDate));
            const cycleLength = differenceInDays(currentStart, previousStart);

            // Filter out wildly anomalous cycle lengths
            if (cycleLength >= 15 && cycleLength <= 90) {
                totalCycleDays += cycleLength;
                validCyclesCount++;
            }
        }
    }

    const avgDuration = Math.round(totalDuration / sortedLogs.length);
    const avgCycleLength = validCyclesCount > 0
        ? Math.round(totalCycleDays / validCyclesCount)
        : 28;

    return { avgCycleLength, avgDuration };
};

/**
 * Returns the current cycle phase based on the last period start and settings.
 * Returns null if not determinable.
 */
export type CyclePhase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export const getCurrentPhase = (
    latestLog: PeriodLog | null,
    settings: UserSettings
): { phase: CyclePhase; dayOfCycle: number } | null => {
    if (!latestLog) return null;

    const startDate = startOfDay(parseISO(latestLog.startDate));
    const today = startOfDay(new Date());
    const dayOfCycle = differenceInDays(today, startDate) + 1;

    if (dayOfCycle < 1) return null;

    // Wrap at cycle length
    const dayInCycle = ((dayOfCycle - 1) % settings.averageCycleLength) + 1;

    if (dayInCycle <= settings.averagePeriodDuration) {
        return { phase: 'menstrual', dayOfCycle };
    } else if (dayInCycle <= 13) {
        return { phase: 'follicular', dayOfCycle };
    } else if (dayInCycle <= 15) {
        return { phase: 'ovulation', dayOfCycle };
    } else {
        return { phase: 'luteal', dayOfCycle };
    }
};

/**
 * Calculates the current daily logging streak (consecutive days logged).
 */
export const calculateStreak = (dailyLogs: Record<string, DailyLog>): number => {
    const today = format(new Date(), 'yyyy-MM-dd');
    let streak = 0;
    let checkDate = today;

    while (dailyLogs[checkDate]) {
        streak++;
        const d = parseISO(checkDate);
        checkDate = format(addDays(d, -1), 'yyyy-MM-dd');
    }

    return streak;
};
