import React, { useState } from 'react';
import type { UserSettings } from '../types';
import { Bell, Save } from 'lucide-react';

interface SettingsProps {
    settings: UserSettings;
    onUpdateSettings: (settings: Partial<UserSettings>) => void;
}

const Settings: React.FC<SettingsProps> = ({ settings, onUpdateSettings }) => {
    const [localSettings, setLocalSettings] = useState(settings);

    const requestNotificationPermission = async () => {
        if (!("Notification" in window)) {
            alert("This browser does not support desktop notification");
            return;
        }

        if (Notification.permission === "granted") {
            setLocalSettings(prev => ({ ...prev, notificationsEnabled: true }));
        } else if (Notification.permission !== "denied") {
            const permission = await Notification.requestPermission();
            if (permission === "granted") {
                setLocalSettings(prev => ({ ...prev, notificationsEnabled: true }));
            }
        }
    };

    const handleToggle = () => {
        if (!localSettings.notificationsEnabled) {
            requestNotificationPermission();
        } else {
            setLocalSettings(prev => ({ ...prev, notificationsEnabled: false }));
        }
    };

    const handleSave = () => {
        onUpdateSettings(localSettings);
    };

    return (
        <div className="settings-container">
            <div className="glass-panel settings-card">
                <div className="settings-header">
                    <Bell size={24} className="settings-icon" />
                    <h3 className="panel-title">Reminders & Alerts</h3>
                </div>

                <div className="setting-row">
                    <div className="setting-info">
                        <h4>Enable Notifications</h4>
                        <p>Get alerted before your period starts.</p>
                    </div>
                    <label className="toggle-switch">
                        <input
                            type="checkbox"
                            checked={localSettings.notificationsEnabled}
                            onChange={handleToggle}
                        />
                        <span className="slider round"></span>
                    </label>
                </div>

                {localSettings.notificationsEnabled && (
                    <div className="setting-row">
                        <div className="setting-info">
                            <h4>Notify Days Before</h4>
                            <p>How many days in advance?</p>
                        </div>
                        <select
                            value={localSettings.notifyDaysBefore}
                            onChange={(e) => setLocalSettings(prev => ({ ...prev, notifyDaysBefore: Number(e.target.value) }))}
                            className="settings-select"
                        >
                            <option value={1}>1 Day</option>
                            <option value={2}>2 Days</option>
                            <option value={3}>3 Days</option>
                            <option value={5}>5 Days</option>
                        </select>
                    </div>
                )}

                <button className="btn-primary" onClick={handleSave}>
                    <Save size={18} /> Save Preferences
                </button>
            </div>

            <div className="glass-panel info-card mt-4">
                <h4>Data Privacy</h4>
                <p className="text-sm text-muted mt-2">
                    Your data is stored <strong>100% locally</strong> on your device's browser. It never touches a cloud server.
                </p>
            </div>
        </div>
    );
};

export default Settings;
