import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, X, Settings, BarChart2, Moon, Sun } from 'lucide-react';
import TodoList from './components/TodoList';
import BlockWebsite from './components/BlockWebsite';
import FocusSoundPlayer from './components/FocusSoundPlayer';
import ReportModal from './components/ReportModal';
import { useTranslation } from 'react-i18next';
import { useSound } from './hooks/useSound';
import { storageGet, storageSet, addFocusSecond, incrementTasksDone, decrementTasksDone, todayKey as storageTodayKey } from './utils/storage';
import './i18n';

const MODE_TIMES = {
  pomodoro: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60
};

export default function App() {
  const { t, i18n } = useTranslation();
  const { playStart, playFinish } = useSound();
  const [mode, setMode] = useState('pomodoro');
  const [timeLeft, setTimeLeft] = useState(MODE_TIMES.pomodoro);
  const [isActive, setIsActive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [theme, setTheme] = useState('dark');

  const [blocklist, setBlocklist] = useState([
    { domain: 'facebook.com', enabled: true },
    { domain: 'youtube.com', enabled: true },
    { domain: 'twitter.com', enabled: true }
  ]);

  const [tasks, setTasks] = useState([]); // Loaded from effect
  const [focusSeconds, setFocusSeconds] = useState(0); // actual real-time focus seconds today

  const timerRef = useRef(null);

  // Helper: today's date string YYYY-MM-DD
  const todayKey = storageTodayKey;

  // Send message to background script to enable/disable blocker
  const updateBlockerStatus = (start, duration) => {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({ type: start ? 'START_POMODORO' : 'STOP_POMODORO', duration });
    }
  };

  useEffect(() => {
    storageGet(['theme']).then((res) => {
      const savedTheme = res.theme || 'dark';
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    });
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    storageSet({ theme: newTheme });
  };

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        // Increment real focus time when in pomodoro mode
        if (mode === 'pomodoro') {
          setFocusSeconds((prev) => {
            const next = prev + 1;
            // Persist to focusHistory (per-day) + legacy keys
            addFocusSecond(next);
            return next;
          });
        }

        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsActive(false);
            playFinish();
            if (mode === 'pomodoro') {
              updateBlockerStatus(false);
              if (Notification.permission === 'granted') {
                new Notification('Pomodoro Finished', { body: 'Time for a break!' });
              }
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isActive, mode]);

  useEffect(() => {
    // Check if pomodoro is currently running in background (alarm exists)
    if (typeof chrome !== 'undefined' && chrome.alarms) {
      chrome.alarms.get('pomodoro_end', (alarm) => {
        if (alarm && alarm.scheduledTime > Date.now()) {
          const remainingSeconds = Math.round((alarm.scheduledTime - Date.now()) / 1000);
          setMode('pomodoro');
          setTimeLeft(remainingSeconds);
          setIsActive(true);
        }
        // Không gọi updateBlockerStatus(false) ở đây —
        // tránh vô tình tắt blocker khi mở tab mới trong lúc đang focus
      });
    }

    // Load today's real focus seconds from focusHistory
    storageGet(['focusHistory', 'focusSeconds', 'focusDate']).then((res) => {
      const key = todayKey();
      // Prefer per-day history key
      if (res.focusHistory && res.focusHistory[key]) {
        setFocusSeconds(res.focusHistory[key].totalSec || 0);
      } else if (res.focusDate === key && res.focusSeconds) {
        // Fallback: legacy single key
        setFocusSeconds(res.focusSeconds);
      }
    });

    // Request notification permission
    if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
      Notification.requestPermission();
    }
    // Load blocklist
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.get(['blocklist'], (res) => {
        if (res.blocklist) {
          setBlocklist(res.blocklist.map(item => typeof item === 'string' ? { domain: item, enabled: true } : item));
        }
      });
    } else {
      const storedBlocklist = localStorage.getItem('blocklist');
      if (storedBlocklist) {
        try {
          const parsed = JSON.parse(storedBlocklist);
          setBlocklist(parsed.map(item => typeof item === 'string' ? { domain: item, enabled: true } : item));
        } catch (e) { }
      }
    }

    // Load language profile locally inside the extension
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.get(['appLang', 'tasks'], (res) => {
        if (res.appLang) {
          i18n.changeLanguage(res.appLang);
        } else {
          const browserLang = navigator.language || navigator.userLanguage;
          const sysLang = browserLang.includes('vi') ? 'vi' : 'en';
          i18n.changeLanguage(sysLang);
        }

        if (res.tasks) {
          setTasks(res.tasks);
        } else {
          setTasks([
            { id: 1, title: i18n.t('read_book'), estPomodoros: 4, actPomodoros: 1, completed: false },
            { id: 2, title: i18n.t('create_report'), estPomodoros: 3, actPomodoros: 0, completed: false }
          ])
        }
      });
    } else {
      const storedLang = localStorage.getItem('appLang');
      if (storedLang) {
        i18n.changeLanguage(JSON.parse(storedLang));
      } else {
        const browserLang = navigator.language || navigator.userLanguage;
        const sysLang = browserLang.includes('vi') ? 'vi' : 'en';
        i18n.changeLanguage(sysLang);
      }

      const storedTasks = localStorage.getItem('tasks');
      if (storedTasks) {
        try { setTasks(JSON.parse(storedTasks)); } catch (e) { }
      } else {
        // local fallback defaults
        setTasks([
          { id: 1, title: i18n.t('read_book'), estPomodoros: 4, actPomodoros: 1, completed: false },
          { id: 2, title: i18n.t('create_report'), estPomodoros: 3, actPomodoros: 0, completed: false }
        ]);
      }
    }

  }, [i18n, i18n.language]); // Need recheck defaults on language reload initially

  const changeLanguage = (langCode) => {
    i18n.changeLanguage(langCode);
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ appLang: langCode });
    } else {
      localStorage.setItem('appLang', JSON.stringify(langCode));
    }
  };

  const toggleTimer = () => {
    if (!isActive) {
      playStart();
      if (mode === 'pomodoro') {
        updateBlockerStatus(true, timeLeft);
      }
    } else if (isActive && mode === 'pomodoro') {
      updateBlockerStatus(false);
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(MODE_TIMES[mode]);
    if (mode === 'pomodoro') updateBlockerStatus(false);
  };

  const changeMode = (newMode) => {
    setMode(newMode);
    setIsActive(false);
    setTimeLeft(MODE_TIMES[newMode]);
    if (isActive && mode === 'pomodoro') updateBlockerStatus(false);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Format real focus time: show minutes if < 1h, else hours
  const focusHours = focusSeconds / 3600;
  const focusDisplay = focusHours >= 1
    ? `${focusHours.toFixed(1)}`
    : `${Math.floor(focusSeconds / 60)}`;

  return (
    <div className="app-container">
      <div className="bg-overlay"></div>

      {/* Focus Sound Player — fixed bottom-left */}
      <FocusSoundPlayer />

      {/* Main Timer Section */}
      <div className="timer-section">

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', zIndex: 10 }}>
          <button className={`btn ${mode === 'pomodoro' ? 'btn-primary' : ''}`} onClick={() => changeMode('pomodoro')}>{t('pomodoro')}</button>
          <button className={`btn ${mode === 'shortBreak' ? 'btn-primary' : ''}`} onClick={() => changeMode('shortBreak')}>{t('shortBreak')}</button>
          <button className={`btn ${mode === 'longBreak' ? 'btn-primary' : ''}`} onClick={() => changeMode('longBreak')}>{t('longBreak')}</button>
        </div>

        <div className={`timer-circle ${isActive ? 'active' : ''}`}>
          <div className="status-text">{mode === 'pomodoro' ? t('focusTime') : t('breakTime')}</div>
          <div className="timer-text">{formatTime(timeLeft)}</div>
        </div>

        <div className="controls">
          <button className="btn btn-primary" style={{ padding: '16px 32px', fontSize: '1.2rem', borderRadius: '30px' }} onClick={toggleTimer}>
            {isActive ? <Pause size={24} /> : <Play size={24} fill="currentColor" />}
            {isActive ? t('pause') : t('startFocus')}
          </button>
          <button className="btn btn-icon" onClick={resetTimer} title="Reset">
            <Square size={20} />
          </button>
        </div>

        {/* Bottom Nav Simulation */}
        <div className="bottom-nav">
          <div className="nav-item" onClick={() => setShowReport(true)}>
            <BarChart2 size={24} />
            <span>{t('report')}</span>
          </div>
          <div className="nav-item" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={24} /> : <Moon size={24} />}
            <span>{theme === 'dark' ? t('light') : t('dark')}</span>
          </div>
          <div className="nav-item" onClick={() => setShowSettings(true)}>
            <Settings size={24} />
            <span>{t('settings')}</span>
          </div>
        </div>

      </div>

      {/* Sidebar Todo Section */}
      <div className="sidebar">
        {/* Stats Card */}
        <div className="card">
          <div className="card-title">{t('todayFocusTime')}</div>
          <div className="focus-duration">
            {focusDisplay}
            <span style={{ fontSize: '1rem', fontWeight: 'normal' }}>
              {focusHours >= 1 ? ` ${t('hours')}` : ' min'}
            </span>
          </div>
        </div>

        {/* Today's Tasks */}
        <TodoList tasks={tasks} setTasks={(newTasks, prevTasks) => {
          // Detect task completion changes to update tasksDone history
          if (prevTasks) {
            newTasks.forEach((task) => {
              const prev = prevTasks.find(t => t.id === task.id);
              if (prev && !prev.completed && task.completed) incrementTasksDone();
              if (prev && prev.completed && !task.completed) decrementTasksDone();
            });
          }
          setTasks(newTasks);
          storageSet({ tasks: newTasks });
        }} />

        {/* Website Block Card */}
        <BlockWebsite blocklist={blocklist} setBlocklist={setBlocklist} />
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowSettings(false) }}>
          <div className="modal-content">
            <div className="modal-header">
              <span>{t('settings')}</span>
              <button className="close-btn" onClick={() => setShowSettings(false)}><X size={24} /></button>
            </div>

            <div className="setting-row">
              <span className="setting-label">{t('language')}:</span>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button
                  className={`btn ${i18n.language === 'en' ? 'btn-primary' : ''}`}
                  onClick={() => changeLanguage('en')}
                  style={{ flex: 1 }}
                >
                  {t('english')}
                </button>
                <button
                  className={`btn ${i18n.language === 'vi' ? 'btn-primary' : ''}`}
                  onClick={() => changeLanguage('vi')}
                  style={{ flex: 1 }}
                >
                  {t('vietnamese')}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReport && (
        <ReportModal
          onClose={() => setShowReport(false)}
          focusSeconds={focusSeconds}
          tasks={tasks}
        />
      )}
    </div>
  );
}
