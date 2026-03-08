import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// translation resources
const resources = {
    en: {
        translation: {
            "pomodoro": "Pomodoro",
            "shortBreak": "Short Break",
            "longBreak": "Long Break",
            "focusTime": "Focus time",
            "breakTime": "Break",
            "pause": "Pause",
            "startFocus": "Start Focus",
            "fullscreen": "Fullscreen",
            "focusSounds": "Focus Sounds",
            "todayFocusTime": "Today's Focus Time",
            "hours": "hours",
            "today": "Today",
            "add_todo": "Add new task...",
            "block_website": "Block Website",
            "block_desc": "These websites will be blocked during focus mode.",
            "block_placeholder": "Example: facebook.com",
            "add": "Add",
            "read_book": "Read book",
            "create_report": "Create PPT report",
            "settings": "Settings",
            "language": "Language",
            "english": "English",
            "vietnamese": "Vietnamese",
            "completed": "Completed",
            "no_tasks": "No tasks yet. Add one above!",
            "day_ago": "day ago",
            "days_ago": "days ago"
        }
    },
    vi: {
        translation: {
            "pomodoro": "Pomodoro",
            "shortBreak": "Nghỉ Ngắn",
            "longBreak": "Nghỉ Dài",
            "focusTime": "Tập trung",
            "breakTime": "Nghỉ ngơi",
            "pause": "Tạm Dừng",
            "startFocus": "Bắt đầu Tập trung",
            "fullscreen": "Toàn màn hình",
            "focusSounds": "Tiếng Động Giúp Tập Trung",
            "todayFocusTime": "Thời Gian Tập Trung Hôm Nay",
            "hours": "giờ",
            "today": "Hôm nay",
            "add_todo": "Thêm nhiệm vụ mới...",
            "block_website": "Chặn Website",
            "block_desc": "Các trang web bị chặn khi tập trung.",
            "block_placeholder": "Ví dụ: facebook.com",
            "add": "Thêm",
            "read_book": "Đọc sách",
            "create_report": "Tạo báo cáo bằng file PPT",
            "settings": "Cài đặt",
            "language": "Ngôn ngữ",
            "english": "Tiếng Anh",
            "vietnamese": "Tiếng Việt",
            "completed": "Đã hoàn thành",
            "no_tasks": "Chưa có task nào. Thêm một task phía trên!",
            "day_ago": "ngày trước",
            "days_ago": "ngày trước"
        }
    }
};

// Check browser language or storage
const getSavedLanguage = () => {
    // Let's default to browser language if available and supported, otherwise English.
    // Wait for storage load happens asynchronously so we start with en and let App handle storage load
    const browserLang = navigator.language || navigator.userLanguage;
    if (browserLang.includes('vi')) return 'vi';
    return 'en';
};

i18n
    .use(initReactI18next)
    .init({
        resources,
        lng: 'en', // Default language initially, will update when storage loaded
        fallbackLng: "en",
        interpolation: {
            escapeValue: false
        }
    });

export default i18n;
