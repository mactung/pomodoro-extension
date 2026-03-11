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
            "days_ago": "days ago",
            "report": "Report",
            "light": "Light",
            "dark": "Dark",
            "done_toast": "✓ Done!",
            "start_focus_view_data": "Start focus to see real data",
            "total_focus_time": "Total Focus Time",
            "focus_this_week": "Focus This Week",
            "focus_today": "Focus Today",
            "tasks_done": "Tasks Completed",
            "tasks_done_week": "Tasks Done This Week",
            "tasks_done_today": "Tasks Done Today",
            "min": "m",
            "overview_28_days": "Overview (Last 28 days)",
            "real_data": "Real data ✓",
            "no_focus_data_start": "No focus data yet. Start a Pomodoro session!",
            "focus_time_chart": "Focus Time",
            "this_week": "This week",
            "no_data": "No data",
            "week": "week",
            "month": "month",
            "focus_goals": "Focus Goals",
            "goal_3h_day": "Goal: 3H/day",
            "this_week_cap": "This week",
            "total_cap": "Total",
            "tasks_completed_list": "Tasks completed",
            "tasks_count": "tasks"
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
            "days_ago": "ngày trước",
            "report": "Báo cáo",
            "light": "Sáng",
            "dark": "Tối",
            "done_toast": "✓ Hoàn thành!",
            "start_focus_view_data": "Bắt đầu focus để thấy dữ liệu thật",
            "total_focus_time": "Tổng Thời Gian Tập Trung",
            "focus_this_week": "Thời Gian Tập Trung Tuần Này",
            "focus_today": "Thời Gian Tập Trung Hôm Nay",
            "tasks_done": "Công Việc Đã Hoàn Tất",
            "tasks_done_week": "Công Việc Hoàn Tất Tuần Này",
            "tasks_done_today": "Công Việc Hoàn Tất Hôm Nay",
            "min": "ph",
            "overview_28_days": "Tổng quan (28 ngày gần nhất)",
            "real_data": "Dữ liệu thật ✓",
            "no_focus_data_start": "Chưa có dữ liệu focus. Hãy bắt đầu một phiên Pomodoro!",
            "focus_time_chart": "Thời Gian Tập Trung",
            "this_week": "Tuần này",
            "no_data": "Chưa có dữ liệu",
            "week": "tuần",
            "month": "tháng",
            "focus_goals": "Mục tiêu tập trung",
            "goal_3h_day": "Mục tiêu: 3H/ngày",
            "this_week_cap": "Tuần này",
            "total_cap": "Tổng cộng",
            "tasks_completed_list": "Nhiệm vụ đã làm",
            "tasks_count": "nhiệm vụ"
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
