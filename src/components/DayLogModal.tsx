import { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { X, Droplets, Smile, Zap, Heart, FileText, Trash2 } from 'lucide-react';
import type { FC } from 'react';
import type { DailyLog, FlowLevel, MoodLevel } from '../types';

interface DayLogModalProps {
    date: string; // YYYY-MM-DD
    existingLog: DailyLog | null;
    onSave: (log: DailyLog) => void;
    onDelete: (date: string) => void;
    onClose: () => void;
}

const FLOW_OPTIONS: { value: FlowLevel; label: string; emoji: string }[] = [
    { value: 'none', label: 'None', emoji: '○' },
    { value: 'spotting', label: 'Spotting', emoji: '·' },
    { value: 'light', label: 'Light', emoji: '◔' },
    { value: 'medium', label: 'Medium', emoji: '◑' },
    { value: 'heavy', label: 'Heavy', emoji: '●' },
];

const MOOD_OPTIONS: { value: MoodLevel; label: string; emoji: string }[] = [
    { value: 1, label: 'Awful', emoji: '😞' },
    { value: 2, label: 'Bad', emoji: '😕' },
    { value: 3, label: 'Okay', emoji: '😐' },
    { value: 4, label: 'Good', emoji: '🙂' },
    { value: 5, label: 'Great', emoji: '😊' },
];

const ScaleSelector: FC<{
    label: string;
    value: number | null;
    onChange: (v: number) => void;
}> = ({ label, value, onChange }) => (
    <div className="scale-row">
        {[1, 2, 3, 4, 5].map((n) => (
            <button
                key={n}
                className={`scale-btn ${value === n ? 'active' : ''}`}
                onClick={() => onChange(n)}
                aria-label={`${label} level ${n}`}
            >
                {n}
            </button>
        ))}
    </div>
);

const DayLogModal: FC<DayLogModalProps> = ({ date, existingLog, onSave, onDelete, onClose }) => {
    const [isPeriod, setIsPeriod] = useState(existingLog?.isPeriod ?? false);
    const [flow, setFlow] = useState<FlowLevel>(existingLog?.flow ?? 'none');
    const [mood, setMood] = useState<MoodLevel | null>(existingLog?.mood ?? null);
    const [pain, setPain] = useState<number | null>(existingLog?.pain ?? null);
    const [tiredness, setTiredness] = useState<number | null>(existingLog?.tiredness ?? null);
    const [notes, setNotes] = useState(existingLog?.notes ?? '');
    const [saved, setSaved] = useState(false);

    // Removed useEffect for flow sync, handling inline

    const handleSave = () => {
        if (!hasData) return;
        // Micro-animation feedback
        setSaved(true);
        setTimeout(() => {
            onSave({
                date,
                isPeriod,
                flow: isPeriod ? flow : 'none',
                mood,
                pain,
                tiredness,
                notes,
            });
            onClose();
        }, 250);
    };

    const hasData = isPeriod || mood !== null || pain !== null || tiredness !== null || notes.trim() !== '';
    const formattedDate = format(parseISO(date), 'EEEE, MMMM do');

    return (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className={`modal-sheet ${saved ? 'modal-saved' : ''}`}>
                {/* Header */}
                <div className="modal-header">
                    <div>
                        <p className="modal-date-label">Daily Log</p>
                        <h2 className="modal-date">{formattedDate}</h2>
                    </div>
                    <button className="icon-button modal-close-btn" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className="modal-body">
                    {/* Period Toggle */}
                    <div className="log-section">
                        <div className="section-header">
                            <Droplets size={18} className="section-icon period-icon" />
                            <span className="section-title">Period</span>
                        </div>
                        <div className="period-toggle-row">
                            <label className="toggle-switch">
                                <input
                                    type="checkbox"
                                    checked={isPeriod}
                                    onChange={(e) => {
                                        const checked = e.target.checked;
                                        setIsPeriod(checked);
                                        if (!checked) setFlow('none');
                                        else if (flow === 'none') setFlow('medium');
                                    }}
                                />
                                <span className="slider round"></span>
                            </label>
                            <span className="toggle-label">{isPeriod ? '🩸 Period day' : 'Not a period day'}</span>
                        </div>

                        {isPeriod && (
                            <div className="flow-options">
                                <p className="sub-label">Flow</p>
                                <div className="flow-row">
                                    {FLOW_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.value}
                                            className={`flow-btn ${flow === opt.value ? 'active' : ''}`}
                                            onClick={() => setFlow(opt.value)}
                                        >
                                            <span className="flow-emoji">{opt.emoji}</span>
                                            <span className="flow-label">{opt.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Mood */}
                    <div className="log-section">
                        <div className="section-header">
                            <Smile size={18} className="section-icon mood-icon" />
                            <span className="section-title">Mood</span>
                        </div>
                        <div className="mood-row">
                            {MOOD_OPTIONS.map((opt) => (
                                <button
                                    key={opt.value}
                                    className={`mood-btn ${mood === opt.value ? 'active' : ''}`}
                                    onClick={() => setMood(mood === opt.value ? null : opt.value)}
                                    title={opt.label}
                                >
                                    <span className="mood-emoji">{opt.emoji}</span>
                                    <span className="mood-label">{opt.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Pain */}
                    <div className="log-section">
                        <div className="section-header">
                            <Zap size={18} className="section-icon pain-icon" />
                            <span className="section-title">Pain</span>
                            <span className="scale-hint">1 = none · 5 = severe</span>
                        </div>
                        <ScaleSelector label="Pain" value={pain} onChange={(v) => setPain(pain === v ? null : v)} />
                    </div>

                    {/* Tiredness */}
                    <div className="log-section">
                        <div className="section-header">
                            <Heart size={18} className="section-icon tired-icon" />
                            <span className="section-title">Tiredness</span>
                            <span className="scale-hint">1 = energized · 5 = exhausted</span>
                        </div>
                        <ScaleSelector label="Tiredness" value={tiredness} onChange={(v) => setTiredness(tiredness === v ? null : v)} />
                    </div>

                    {/* Notes */}
                    <div className="log-section">
                        <div className="section-header">
                            <FileText size={18} className="section-icon notes-icon" />
                            <span className="section-title">Notes</span>
                        </div>
                        <textarea
                            className="notes-input"
                            placeholder="How are you feeling today? Any symptoms?"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="modal-footer">
                    {existingLog && (
                        <button
                            className="btn-delete"
                            onClick={() => { onDelete(date); onClose(); }}
                        >
                            <Trash2 size={16} />
                            Delete
                        </button>
                    )}
                    <div className="save-col">
                        {!hasData && (
                            <p className="save-hint">Log at least one field to save</p>
                        )}
                        <button
                            className={`btn-primary modal-save-btn ${saved ? 'btn-saved' : ''}`}
                            onClick={handleSave}
                            disabled={!hasData}
                        >
                            {saved ? '✓ Saved!' : 'Save Log'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DayLogModal;
