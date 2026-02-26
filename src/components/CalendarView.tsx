import { useState } from 'react';
import {
    format, addMonths, subMonths, startOfMonth, endOfMonth,
    startOfWeek, endOfWeek, isSameMonth, isSameDay, addDays,
    parseISO, isWithinInterval, startOfDay, isBefore
} from 'date-fns';
import { ChevronLeft, ChevronRight, Target } from 'lucide-react';
import type { PeriodLog, CyclePrediction, DailyLog } from '../types';

interface CalendarViewProps {
    logs: PeriodLog[];
    dailyLogs: Record<string, DailyLog>;
    prediction: CyclePrediction | null;
    onDayClick: (dateStr: string) => void;
    onRemoveLog: (logId: string) => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({ logs, dailyLogs, prediction, onDayClick }) => {
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
    const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

    // Determine if a day is part of an existing period log
    const getLogForDay = (day: Date): PeriodLog | undefined => {
        return logs.find(log => {
            const start = startOfDay(parseISO(log.startDate));
            const end = startOfDay(parseISO(log.endDate));
            return isWithinInterval(day, { start, end });
        });
    };

    const getDailyLog = (day: Date): DailyLog | undefined => {
        const key = format(day, 'yyyy-MM-dd');
        return dailyLogs[key];
    };

    const isPredictedPeriodDay = (day: Date) => {
        if (!prediction) return false;
        return isWithinInterval(day, {
            start: startOfDay(prediction.nextPeriodStart),
            end: startOfDay(prediction.nextPeriodEnd)
        });
    };

    const renderHeader = () => {
        return (
            <div className="calendar-header">
                <button onClick={prevMonth} className="icon-button"><ChevronLeft size={24} /></button>
                <h2 className="month-label text-gradient">{format(currentMonth, 'MMMM yyyy')}</h2>
                <button onClick={nextMonth} className="icon-button"><ChevronRight size={24} /></button>
            </div>
        );
    };

    const renderDays = () => {
        const dateFormat = "eee";
        const days = [];
        const startDate = startOfWeek(currentMonth);

        for (let i = 0; i < 7; i++) {
            days.push(
                <div className="day-name" key={i}>
                    {format(addDays(startDate, i), dateFormat)}
                </div>
            );
        }
        return <div className="days-row">{days}</div>;
    };

    const renderCells = () => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(monthStart);
        const startDate = startOfWeek(monthStart);
        const endDate = endOfWeek(monthEnd);

        const dateFormat = "d";
        const rows = [];
        let days = [];
        let day = startDate;

        while (day <= endDate) {
            for (let i = 0; i < 7; i++) {
                const formattedDate = format(day, dateFormat);
                const cloneDay = new Date(day);
                const periodLog = getLogForDay(cloneDay);
                const dailyLog = getDailyLog(cloneDay);
                const isPredicted = isPredictedPeriodDay(cloneDay);
                const isDisabled = !isSameMonth(day, monthStart);
                const isToday = isSameDay(day, new Date());
                const isFuture = !isBefore(day, startOfDay(new Date())) && !isToday;

                // Period day: either via PeriodLog or DailyLog.isPeriod
                const isPeriodDay = !!periodLog || (dailyLog?.isPeriod ?? false);

                let cellClass = "cell-day";
                if (isDisabled) cellClass += " disabled";
                else if (isToday) cellClass += " today";
                if (isPeriodDay) cellClass += " has-log";
                else if (isPredicted) cellClass += " predicted";
                if (dailyLog && !isPeriodDay) cellClass += " has-daily-log";

                days.push(
                    <div
                        className={cellClass}
                        key={day.toString()}
                        onClick={() => {
                            if (!isDisabled) {
                                if (isFuture) {
                                    // only allow future clicks for predicted days as info
                                    return;
                                }
                                const dateString = format(cloneDay, 'yyyy-MM-dd');
                                onDayClick(dateString);
                            }
                        }}
                    >
                        <span className="date-number">{formattedDate}</span>
                        {isPeriodDay && isSameDay(cloneDay, startOfDay(parseISO(periodLog?.startDate ?? format(cloneDay, 'yyyy-MM-dd')))) && (
                            <div className="indicator start-dot" />
                        )}
                        {isPredicted && isSameDay(cloneDay, startOfDay(prediction!.nextPeriodStart)) && (
                            <Target size={12} className="indicator predicted-dot" />
                        )}
                        {dailyLog && !isPeriodDay && (
                            <div className="indicator daily-dot" />
                        )}
                    </div>
                );
                day = addDays(day, 1);
            }
            rows.push(
                <div className="calendar-row" key={day.toString()}>
                    {days}
                </div>
            );
            days = [];
        }
        return <div className="calendar-grid">{rows}</div>;
    };

    return (
        <div className="calendar glass-panel">
            {renderHeader()}
            {renderDays()}
            {renderCells()}

            <div className="calendar-legend">
                <div className="legend-item"><span className="dot current-log"></span> Period</div>
                <div className="legend-item"><span className="dot logged-dot"></span> Daily Log</div>
                <div className="legend-item"><span className="dot predicted-log"></span> Predicted</div>
            </div>

            <p className="tap-hint">Tap any past or current day to log</p>
        </div>
    );
};

export default CalendarView;
