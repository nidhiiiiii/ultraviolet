import { useState } from 'react';
import { useCycleData } from './hooks/useCycleData';
import { predictNextCycle, getMergedPeriodLogs } from './utils/cycleLogic';
import CalendarView from './components/CalendarView';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';
import DayLogModal from './components/DayLogModal';
import { Calendar, TrendingUp, Settings as SettingsIcon } from 'lucide-react';
import './App.css';

function App() {
  const { data, isLoaded, deletePeriodLog, updateSettings, saveDailyLog, deleteDailyLog } = useCycleData();
  const [activeTab, setActiveTab] = useState<'calendar' | 'dashboard' | 'settings'>('calendar');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  if (!isLoaded) return <div className="loading-state">Loading Aura...</div>;

  // Merge stored logs with daily-log-derived period entries (dailyLogs are source of truth)
  const mergedLogs = getMergedPeriodLogs(data.logs, data.dailyLogs);
  const sortedLogs = [...mergedLogs].sort((a, b) => (a.startDate > b.startDate ? -1 : 1));
  const latestLog = sortedLogs.length > 0 ? sortedLogs[0] : null;
  const prediction = predictNextCycle(latestLog, data.settings);

  const tabs = [
    { id: 'calendar', icon: Calendar, label: 'Calendar' },
    { id: 'dashboard', icon: TrendingUp, label: 'Insights' },
    { id: 'settings', icon: SettingsIcon, label: 'Settings' }
  ];

  const handleDayClick = (dateStr: string) => {
    setSelectedDate(dateStr);
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1 className="app-title text-gradient">Logger</h1>
      </header>

      <main className="main-content">
        {activeTab === 'calendar' && (
          <CalendarView
            logs={data.logs}
            dailyLogs={data.dailyLogs}
            prediction={prediction}
            onDayClick={handleDayClick}
            onRemoveLog={deletePeriodLog}
          />
        )}

        {activeTab === 'dashboard' && (
          <Dashboard data={data} prediction={prediction} mergedLogs={mergedLogs} />
        )}

        {activeTab === 'settings' && (
          <Settings settings={data.settings} onUpdateSettings={updateSettings} />
        )}
      </main>

      <nav className="bottom-nav">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`nav-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id as 'calendar' | 'dashboard' | 'settings')}
          >
            <tab.icon size={24} className="nav-icon" />
            <span className="nav-label">{tab.label}</span>
          </button>
        ))}
      </nav>

      {selectedDate && (
        <DayLogModal
          date={selectedDate}
          existingLog={data.dailyLogs[selectedDate] ?? null}
          onSave={saveDailyLog}
          onDelete={deleteDailyLog}
          onClose={() => setSelectedDate(null)}
        />
      )}
    </div>
  );
}

export default App;
