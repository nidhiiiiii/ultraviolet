import { useState, useEffect, useCallback } from 'react';
import type { PeriodLog, UserSettings, CycleData } from '../types';

const STORAGE_KEY = 'aura_cycle_data';

const DEFAULT_SETTINGS: UserSettings = {
    averageCycleLength: 28,
    averagePeriodDuration: 5,
    notificationsEnabled: false,
    notifyDaysBefore: 2,
};

/** Deep-merges stored settings with defaults so missing keys never become undefined */
const mergeWithDefaults = (stored: Partial<UserSettings>): UserSettings => ({
    ...DEFAULT_SETTINGS,
    ...stored,
});

/** Safe parse helper — returns null on any error */
const safeParse = (raw: string): CycleData | null => {
    try {
        const parsed = JSON.parse(raw) as Partial<CycleData>;
        return {
            logs: Array.isArray(parsed.logs) ? parsed.logs : [],
            dailyLogs: parsed.dailyLogs && typeof parsed.dailyLogs === 'object' ? parsed.dailyLogs : {},
            settings: mergeWithDefaults(parsed.settings ?? {}),
        };
    } catch {
        return null;
    }
};

export type StorageErrorType = 'quota' | 'parse' | null;

export const useCycleData = () => {
    const [data, setData] = useState<CycleData>({
        logs: [],
        dailyLogs: {},
        settings: DEFAULT_SETTINGS,
    });

    const [isLoaded, setIsLoaded] = useState(false);
    const [storageError, setStorageError] = useState<StorageErrorType>(null);

    // Load from local storage on mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                const parsedData = safeParse(stored);
                if (parsedData) {
                    setData(parsedData);
                } else {
                    setStorageError('parse');
                }
            }
        } catch (e) {
            console.error("Failed to load cycle data from local storage", e);
            setStorageError('parse');
        } finally {
            setIsLoaded(true);
        }
    }, []);

    // Save to local storage whenever data changes
    useEffect(() => {
        if (!isLoaded) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
            setStorageError(null); // Clear any previous error on successful write
        } catch (e: unknown) {
            console.error("Failed to save cycle data to local storage", e);
            // Detect quota exceeded
            if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
                setStorageError('quota');
            } else {
                setStorageError('parse');
            }
        }
    }, [data, isLoaded]);

    // --- Period log methods ---
    const addPeriodLog = useCallback((log: PeriodLog) => {
        setData(prev => ({ ...prev, logs: [...prev.logs, log] }));
    }, []);

    const updatePeriodLog = useCallback((id: string, updatedLog: Partial<PeriodLog>) => {
        setData(prev => ({
            ...prev,
            logs: prev.logs.map(log => log.id === id ? { ...log, ...updatedLog } : log)
        }));
    }, []);

    const deletePeriodLog = useCallback((id: string) => {
        setData(prev => ({ ...prev, logs: prev.logs.filter(log => log.id !== id) }));
    }, []);

    // --- Settings ---
    const updateSettings = useCallback((newSettings: Partial<UserSettings>) => {
        setData(prev => ({ ...prev, settings: { ...prev.settings, ...newSettings } }));
    }, []);

    // --- Daily log methods ---
    const saveDailyLog = useCallback((log: import('../types').DailyLog) => {
        setData(prev => ({
            ...prev,
            dailyLogs: { ...prev.dailyLogs, [log.date]: log }
        }));
    }, []);

    const deleteDailyLog = useCallback((date: string) => {
        setData(prev => {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { [date]: _removed, ...rest } = prev.dailyLogs;
            return { ...prev, dailyLogs: rest };
        });
    }, []);

    const clearStorageError = useCallback(() => setStorageError(null), []);

    return {
        data,
        isLoaded,
        storageError,
        clearStorageError,
        addPeriodLog,
        updatePeriodLog,
        deletePeriodLog,
        updateSettings,
        saveDailyLog,
        deleteDailyLog,
    };
};
