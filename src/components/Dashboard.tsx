import { useMemo, useState } from 'react';
import type { FC } from 'react';
import type { CycleData, CyclePrediction } from '../types';
import { calculateAverages, calculateStreak, getCurrentPhase, type CyclePhase } from '../utils/cycleLogic';
import { format, parseISO, differenceInDays, subDays } from 'date-fns';
import { Activity, Calendar as CalendarIcon, Clock, Droplets, Smile, Zap, Heart, TrendingUp, Flame } from 'lucide-react';

interface DashboardProps {
    data: CycleData;
    prediction: CyclePrediction | null;
    mergedLogs: import('../types').PeriodLog[];
}

const MOOD_EMOJI: Record<number, string> = { 1: '😞', 2: '😕', 3: '😐', 4: '🙂', 5: '😊' };
const FLOW_LABEL: Record<string, string> = { none: 'None', spotting: 'Spotting', light: 'Light', medium: 'Medium', heavy: 'Heavy' };

const PHASE_INFO: Record<CyclePhase, { label: string; color: string; description: string; emoji: string }> = {
    menstrual: { label: 'Menstrual', color: '#ff477e', description: 'Rest and be kind to yourself', emoji: '🩸' },
    follicular: { label: 'Follicular', color: '#7b2cbf', description: 'Energy building — great for new starts', emoji: '🌱' },
    ovulation: { label: 'Ovulation', color: '#f4a261', description: 'Peak energy and confidence', emoji: '✨' },
    luteal: { label: 'Luteal', color: '#457b9d', description: 'Slow down, reflect, nurture yourself', emoji: '🌙' },
};

function avg(nums: number[]): number | null {
    if (!nums.length) return null;
    return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}

const Dashboard: FC<DashboardProps> = ({ data, prediction, mergedLogs }) => {
    const { dailyLogs } = data;

    const { avgCycleLength, avgDuration } = useMemo(() => calculateAverages(mergedLogs), [mergedLogs]);

    const daysUntil = prediction
        ? Math.max(0, differenceInDays(prediction.nextPeriodStart, new Date()))
        : null;

    const recentLogs = useMemo(() => {
        const cutoff = subDays(new Date(), 30);
        return Object.values(dailyLogs).filter(l => parseISO(l.date) >= cutoff);
    }, [dailyLogs]);

    const moodVals = recentLogs.filter(l => l.mood !== null).map(l => l.mood as number);
    const painVals = recentLogs.filter(l => l.pain !== null).map(l => l.pain as number);
    const tiredVals = recentLogs.filter(l => l.tiredness !== null).map(l => l.tiredness as number);
    const avgMood = useMemo(() => avg(moodVals), [moodVals]);
    const avgPain = useMemo(() => avg(painVals), [painVals]);
    const avgTired = useMemo(() => avg(tiredVals), [tiredVals]);

    const totalDaysLogged = Object.keys(dailyLogs).length;
    const streak = useMemo(() => calculateStreak(dailyLogs), [dailyLogs]);

    const sortedLogs = useMemo(() => [...mergedLogs].sort((a, b) => (a.startDate > b.startDate ? -1 : 1)), [mergedLogs]);

    const latestLog = sortedLogs.length > 0 ? sortedLogs[0] : null;
    const phaseInfo = getCurrentPhase(latestLog, data.settings);
    const phase = phaseInfo ? PHASE_INFO[phaseInfo.phase] : null;

    const [showAllHistory, setShowAllHistory] = useState(false);
    const visibleLogs = showAllHistory ? sortedLogs : sortedLogs.slice(0, 5);

    return (
        <div className="dashboard-container">

            {/* Cycle Phase Card */}
            {phase && phaseInfo && (
                <div className="glass-panel phase-card" style={{ '--phase-color': phase.color } as React.CSSProperties}>
                    <div className="phase-emoji">{phase.emoji}</div>
                    <div className="phase-content">
                        <div className="phase-tag" style={{ color: phase.color }}>
                            {phase.label} Phase · Day {phaseInfo.dayOfCycle}
                        </div>
                        <p className="phase-desc">{phase.description}</p>
                    </div>
                </div>
            )}

            {/* Next Period Card */}
            <div className="glass-panel highlight-card">
                <div className="card-icon"><Activity size={28} color="var(--color-primary)" /></div>
                <div className="card-content">
                    <h3 className="card-title">Next Period</h3>
                    <div className="big-number text-gradient">
                        {daysUntil !== null ? `${daysUntil}d` : '—'}
                    </div>
                    <p className="card-subtitle">
                        {prediction
                            ? format(prediction.nextPeriodStart, 'MMM do, yyyy')
                            : 'Log a period day to predict'}
                    </p>
                </div>
                {streak > 1 && (
                    <div className="streak-badge">
                        <Flame size={14} />
                        {streak}d streak
                    </div>
                )}
            </div>

            {/* Cycle Stats Grid */}
            <div className="stats-grid">
                <div className="glass-panel stat-card">
                    <CalendarIcon size={22} className="stat-icon" />
                    <div className="stat-value">{avgCycleLength}d</div>
                    <div className="stat-label">Avg Cycle</div>
                </div>
                <div className="glass-panel stat-card">
                    <Clock size={22} className="stat-icon" />
                    <div className="stat-value">{avgDuration}d</div>
                    <div className="stat-label">Avg Period</div>
                </div>
                <div className="glass-panel stat-card">
                    <TrendingUp size={22} className="stat-icon" />
                    <div className="stat-value">{mergedLogs.length}</div>
                    <div className="stat-label">Cycles Logged</div>
                </div>
                <div className="glass-panel stat-card">
                    <Droplets size={22} className="stat-icon" />
                    <div className="stat-value">{totalDaysLogged}</div>
                    <div className="stat-label">Days Tracked</div>
                </div>
            </div>

            {/* Wellbeing Summary (last 30 days) */}
            {recentLogs.length > 0 && (
                <div className="glass-panel history-panel">
                    <h3 className="panel-title"><Smile size={18} /> Wellbeing · Last 30 Days</h3>
                    <div className="wellbeing-grid">
                        <div className="wellbeing-item">
                            <div className="wellbeing-val">
                                {avgMood !== null
                                    ? <>{MOOD_EMOJI[Math.round(avgMood)]} <span className="w-num">{avgMood}</span></>
                                    : <span className="w-num">—</span>}
                            </div>
                            <div className="wellbeing-label">Avg Mood</div>
                        </div>
                        <div className="wellbeing-item">
                            <Zap size={18} className="w-icon-pain" />
                            <div className="wellbeing-val">
                                <span className="w-num">{avgPain !== null ? avgPain : '—'}</span>
                                {avgPain !== null && <span className="w-denom">/5</span>}
                            </div>
                            <div className="wellbeing-label">Avg Pain</div>
                        </div>
                        <div className="wellbeing-item">
                            <Heart size={18} className="w-icon-tired" />
                            <div className="wellbeing-val">
                                <span className="w-num">{avgTired !== null ? avgTired : '—'}</span>
                                {avgTired !== null && <span className="w-denom">/5</span>}
                            </div>
                            <div className="wellbeing-label">Avg Tiredness</div>
                        </div>
                    </div>
                    <p className="wellbeing-note">{recentLogs.length} days logged this month</p>
                </div>
            )}

            {/* Recent Period History */}
            <div className="glass-panel history-panel">
                <h3 className="panel-title"><TrendingUp size={18} /> Period History</h3>
                {sortedLogs.length === 0 ? (
                    <div className="empty-state">
                        <p>No period cycles logged yet.</p>
                        <p className="empty-hint">Tap a day on the Calendar and toggle Period on.</p>
                    </div>
                ) : (
                    <>
                        <ul className="history-list">
                            {visibleLogs.map(log => {
                                const periodDailyEntries = Object.values(dailyLogs)
                                    .filter(dl => dl.isPeriod &&
                                        dl.date >= log.startDate &&
                                        dl.date <= log.endDate &&
                                        dl.flow !== 'none');
                                const flows = periodDailyEntries.map(d => d.flow);
                                const dominantFlow = flows.length
                                    ? [...flows].sort((a, b) =>
                                        flows.filter(f => f === b).length - flows.filter(f => f === a).length)[0]
                                    : null;

                                return (
                                    <li key={log.id} className="history-item">
                                        <div>
                                            <span className="history-date">
                                                {format(parseISO(log.startDate), 'MMM do')} → {format(parseISO(log.endDate), 'MMM do')}
                                            </span>
                                            {dominantFlow && (
                                                <span className="history-flow-tag">
                                                    {FLOW_LABEL[dominantFlow]}
                                                </span>
                                            )}
                                        </div>
                                        <span className="history-duration">{log.duration}d</span>
                                    </li>
                                );
                            })}
                        </ul>
                        {sortedLogs.length > 5 && (
                            <button className="show-all-btn" onClick={() => setShowAllHistory(v => !v)}>
                                {showAllHistory ? 'Show Less ↑' : `View All ${sortedLogs.length} cycles ↓`}
                            </button>
                        )}
                    </>
                )}
            </div>

            {/* Fertile Window (when available) */}
            {prediction && (
                <div className="glass-panel fertile-card">
                    <div className="fertile-row">
                        <div className="fertile-block">
                            <p className="fertile-label">🌸 Fertile Window</p>
                            <p className="fertile-dates">
                                {format(prediction.fertileWindowStart, 'MMM do')} – {format(prediction.fertileWindowEnd, 'MMM do')}
                            </p>
                        </div>
                        <div className="fertile-block">
                            <p className="fertile-label">🥚 Ovulation</p>
                            <p className="fertile-dates">{format(prediction.ovulationDate, 'MMM do')}</p>
                        </div>
                    </div>
                    <p className="fertile-note">Estimated · based on average cycle</p>
                </div>
            )}

        </div>
    );
};

export default Dashboard;
