import React, { useState, useRef } from 'react';
import { Plus, CheckCircle, Circle, Trash2, List, ChevronDown, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

export default function TodoList({ tasks, setTasks }) {
    const { t } = useTranslation();
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [showCompleted, setShowCompleted] = useState(false);

    const dragItem = useRef(null);
    const dragOverItem = useRef(null);

    // Split tasks
    const activeTasks = tasks.filter(t => !t.completed);
    const completedTasks = tasks
        .filter(t => t.completed)
        .filter(t => !t.completedAt || (Date.now() - t.completedAt) < TWO_WEEKS_MS);

    const handleDragStart = (e, position) => {
        dragItem.current = position;
        setTimeout(() => {
            if (e.target) e.target.style.opacity = '0.5';
        }, 0);
    };

    const handleDragEnter = (e, position) => {
        dragOverItem.current = position;
    };

    const handleDragEnd = (e) => {
        if (e.target) e.target.style.opacity = '1';
        if (
            dragItem.current !== null &&
            dragOverItem.current !== null &&
            dragItem.current !== dragOverItem.current
        ) {
            const copyListItems = [...activeTasks];
            const dragItemContent = copyListItems[dragItem.current];
            copyListItems.splice(dragItem.current, 1);
            copyListItems.splice(dragOverItem.current, 0, dragItemContent);
            // Merge back: active (reordered) + completed
            setTasks([...copyListItems, ...completedTasks]);
        }
        dragItem.current = null;
        dragOverItem.current = null;
    };

    const addTask = (e) => {
        e.preventDefault();
        if (!newTaskTitle.trim()) return;
        setTasks([...tasks, { id: Date.now(), title: newTaskTitle, completed: false }]);
        setNewTaskTitle('');
    };

    const toggleTaskCompleted = (id) => {
        setTasks(tasks.map(task => {
            if (task.id !== id) return task;
            const nowCompleted = !task.completed;
            return {
                ...task,
                completed: nowCompleted,
                completedAt: nowCompleted ? Date.now() : null,
            };
        }));
    };

    const removeTask = (id) => setTasks(tasks.filter(t => t.id !== id));

    // Format time since completed
    const formatAge = (completedAt) => {
        if (!completedAt) return '';
        const diffMs = Date.now() - completedAt;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        if (diffDays === 0) return t('today');
        if (diffDays === 1) return `1 ${t('day_ago') || 'ngày trước'}`;
        return `${diffDays} ${t('days_ago') || 'ngày trước'}`;
    };

    return (
        <div className="card" style={{ flex: 1 }}>
            <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {t('today')}
                <List size={18} />
            </div>

            {/* Active tasks */}
            <div className="todo-list">
                {activeTasks.length === 0 && (
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textAlign: 'center', padding: '1rem 0' }}>
                        {t('no_tasks') || 'Không có task nào'}
                    </div>
                )}
                {activeTasks.map((task, index) => (
                    <div
                        key={task.id}
                        className="todo-item"
                        draggable
                        onDragStart={(e) => handleDragStart(e, index)}
                        onDragEnter={(e) => handleDragEnter(e, index)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => e.preventDefault()}
                        style={{ cursor: 'grab' }}
                    >
                        <div onClick={() => toggleTaskCompleted(task.id)} style={{ cursor: 'pointer' }}>
                            <Circle size={20} color="var(--text-secondary)" />
                        </div>
                        <div className="todo-content">
                            <div className="todo-title">{task.title}</div>
                        </div>
                        <div onClick={() => removeTask(task.id)} style={{ cursor: 'pointer', padding: '4px' }}>
                            <Trash2 size={16} color="var(--text-secondary)" />
                        </div>
                    </div>
                ))}
            </div>

            {/* Add task form */}
            <form onSubmit={addTask} className="add-todo" style={{ marginTop: '1rem' }}>
                <input
                    type="text"
                    className="add-input"
                    placeholder={t('add_todo')}
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-icon">
                    <Plus size={20} />
                </button>
            </form>

            {/* Completed section */}
            {completedTasks.length > 0 && (
                <div style={{ marginTop: '1.25rem' }}>
                    <div
                        onClick={() => setShowCompleted(!showCompleted)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer',
                            color: 'var(--text-secondary)',
                            fontSize: '0.8rem',
                            textTransform: 'uppercase',
                            letterSpacing: '1px',
                            userSelect: 'none',
                            paddingBottom: '0.5rem',
                            borderTop: '1px solid rgba(255,255,255,0.06)',
                            paddingTop: '0.75rem',
                        }}
                    >
                        {showCompleted ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        {t('completed') || 'Đã hoàn thành'} ({completedTasks.length})
                    </div>

                    {showCompleted && (
                        <div className="todo-list" style={{ marginTop: '0.5rem' }}>
                            {completedTasks.map((task) => (
                                <div
                                    key={task.id}
                                    className="todo-item completed"
                                    style={{ cursor: 'default' }}
                                >
                                    <div onClick={() => toggleTaskCompleted(task.id)} style={{ cursor: 'pointer', flexShrink: 0 }}>
                                        <CheckCircle size={20} color="var(--accent-color)" />
                                    </div>
                                    <div className="todo-content">
                                        <div className="todo-title">{task.title}</div>
                                        {task.completedAt && (
                                            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                                ✓ {formatAge(task.completedAt)}
                                            </div>
                                        )}
                                    </div>
                                    <div onClick={() => removeTask(task.id)} style={{ cursor: 'pointer', padding: '4px', flexShrink: 0 }}>
                                        <Trash2 size={16} color="var(--text-secondary)" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
