import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Plus, CheckCircle, Circle, Trash2, List, ChevronDown, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

/* ─────────────────────────────────────────────
   CONFETTI PARTICLE BURST
   Renders N colored particles that fly outward
   from a given (x, y) screen position.
───────────────────────────────────────────── */
const CONFETTI_COLORS = ['#10b981', '#34d399', '#6ee7b7', '#fbbf24', '#f472b6', '#818cf8'];

function Confetti({ origin, onDone }) {
    const canvasRef = useRef(null);
    const rafRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const particles = Array.from({ length: 28 }, () => {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 5;
            return {
                x: origin.x,
                y: origin.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 2,
                size: 4 + Math.random() * 5,
                color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
                alpha: 1,
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.3,
                shape: Math.random() > 0.5 ? 'rect' : 'circle',
            };
        });

        let frame = 0;
        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            frame++;
            let alive = false;
            particles.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.18; // gravity
                p.vx *= 0.98;  // air resistance
                p.alpha -= 0.022;
                p.rotation += p.rotSpeed;
                if (p.alpha > 0) {
                    alive = true;
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, p.alpha);
                    ctx.fillStyle = p.color;
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rotation);
                    if (p.shape === 'rect') {
                        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
                    } else {
                        ctx.beginPath();
                        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.restore();
                }
            });
            if (alive) {
                rafRef.current = requestAnimationFrame(animate);
            } else {
                onDone?.();
            }
        };
        rafRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(rafRef.current);
    }, []);

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'fixed', inset: 0,
                pointerEvents: 'none',
                zIndex: 9999,
            }}
        />
    );
}

/* ─────────────────────────────────────────────
   DONE TOAST
   A small floating "✓ Done!" pill that fades in
   then slides up and fades out.
───────────────────────────────────────────── */
function DoneToast({ origin, message }) {
    return (
        <div style={{
            position: 'fixed',
            left: origin.x,
            top: origin.y - 36,
            transform: 'translateX(-50%)',
            background: 'linear-gradient(135deg, #10b981, #059669)',
            color: '#fff',
            fontSize: '0.78rem',
            fontWeight: 700,
            padding: '4px 14px',
            borderRadius: 20,
            pointerEvents: 'none',
            zIndex: 10000,
            boxShadow: '0 4px 16px rgba(16,185,129,0.4)',
            animation: 'doneToastAnim 900ms ease-out forwards',
            whiteSpace: 'nowrap',
            letterSpacing: '0.04em',
        }}>
            {message}
        </div>
    );
}

/* ─────────────────────────────────────────────
   ANIMATED CHECKMARK ICON
───────────────────────────────────────────── */
function CheckIcon({ justCompleted }) {
    return (
        <span style={{
            display: 'inline-flex',
            animation: justCompleted ? 'checkBounce 500ms cubic-bezier(.36,1.8,.58,1) forwards' : 'none',
            transformOrigin: 'center',
        }}>
            <CheckCircle size={20} color="#10b981" />
        </span>
    );
}

/* ─────────────────────────────────────────────
   MAIN TODO LIST
───────────────────────────────────────────── */
export default function TodoList({ tasks, setTasks }) {
    const { t } = useTranslation();
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [showCompleted, setShowCompleted] = useState(false);

    // Track which task was just completed (for animations)
    const [justCompletedId, setJustCompletedId] = useState(null);
    // Confetti & toast state
    const [confetti, setConfetti] = useState(null); // { x, y } | null
    const [toast, setToast] = useState(null);        // { x, y } | null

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

    const toggleTaskCompleted = useCallback((id, e) => {
        const task = tasks.find(t => t.id === id);
        const becomingCompleted = !task?.completed;

        const updated = tasks.map(t => {
            if (t.id !== id) return t;
            return {
                ...t,
                completed: becomingCompleted,
                completedAt: becomingCompleted ? Date.now() : null,
            };
        });
        setTasks(updated, tasks);

        // Only play celebration when marking as DONE (not undoing)
        if (becomingCompleted && e) {
            const rect = e.currentTarget.getBoundingClientRect();
            const origin = {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
            };
            setJustCompletedId(id);
            setConfetti(origin);
            setToast(origin);

            // Clear "just completed" state after animation
            setTimeout(() => setJustCompletedId(null), 600);
            // Clear toast after it animates out
            setTimeout(() => setToast(null), 950);
        }
    }, [tasks, setTasks]);

    const removeTask = (id) => setTasks(tasks.filter(t => t.id !== id));

    const formatAge = (completedAt) => {
        if (!completedAt) return '';
        const diffMs = Date.now() - completedAt;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        if (diffDays === 0) return t('today');
        if (diffDays === 1) return `1 ${t('day_ago') || 'ngày trước'}`;
        return `${diffDays} ${t('days_ago') || 'ngày trước'}`;
    };

    return (
        <>
            {/* ── CSS keyframes injected once ── */}
            <style>{`
                @keyframes checkBounce {
                    0%   { transform: scale(1); }
                    30%  { transform: scale(1.55) rotate(-8deg); }
                    55%  { transform: scale(0.85) rotate(4deg); }
                    75%  { transform: scale(1.18) rotate(-2deg); }
                    100% { transform: scale(1) rotate(0deg); }
                }
                @keyframes doneToastAnim {
                    0%   { opacity: 0; transform: translateX(-50%) translateY(8px) scale(0.85); }
                    20%  { opacity: 1; transform: translateX(-50%) translateY(0px) scale(1.05); }
                    60%  { opacity: 1; transform: translateX(-50%) translateY(-4px) scale(1); }
                    100% { opacity: 0; transform: translateX(-50%) translateY(-18px) scale(0.9); }
                }
                @keyframes rowFlash {
                    0%   { background: rgba(16, 185, 129, 0); box-shadow: none; }
                    25%  { background: rgba(16, 185, 129, 0.18); box-shadow: 0 0 0 2px rgba(16,185,129,0.3); }
                    100% { background: var(--item-row-bg); box-shadow: none; }
                }
                .todo-item--completing {
                    animation: rowFlash 700ms ease-out forwards !important;
                }
                @keyframes strikethrough {
                    from { width: 0; }
                    to   { width: 100%; }
                }
                .todo-title--done {
                    position: relative;
                    color: var(--text-secondary);
                }
                .todo-title--done::after {
                    content: '';
                    position: absolute;
                    left: 0; top: 50%;
                    height: 1.5px;
                    background: var(--accent-color);
                    animation: strikethrough 350ms ease-out forwards;
                }
            `}</style>

            {/* ── Confetti canvas ── */}
            {confetti && (
                <Confetti
                    origin={confetti}
                    onDone={() => setConfetti(null)}
                />
            )}

            {/* ── Done toast ── */}
            {toast && <DoneToast origin={toast} message={t('done_toast')} />}

            {/* ── Card ── */}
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
                    {activeTasks.map((task, index) => {
                        const isCompleting = justCompletedId === task.id;
                        return (
                            <div
                                key={task.id}
                                className={`todo-item${isCompleting ? ' todo-item--completing' : ''}`}
                                draggable
                                onDragStart={(e) => handleDragStart(e, index)}
                                onDragEnter={(e) => handleDragEnter(e, index)}
                                onDragEnd={handleDragEnd}
                                onDragOver={(e) => e.preventDefault()}
                                style={{ cursor: 'grab', transition: 'background 0.2s' }}
                            >
                                {/* Checkbox area */}
                                <div
                                    onClick={(e) => toggleTaskCompleted(task.id, e)}
                                    style={{ cursor: 'pointer', flexShrink: 0, display: 'flex', alignItems: 'center' }}
                                >
                                    {isCompleting
                                        ? <CheckIcon justCompleted />
                                        : <Circle size={20} color="var(--text-secondary)" />
                                    }
                                </div>

                                <div className="todo-content">
                                    <div className={`todo-title${isCompleting ? ' todo-title--done' : ''}`}>
                                        {task.title}
                                    </div>
                                </div>

                                <div onClick={() => removeTask(task.id)} style={{ cursor: 'pointer', padding: '4px' }}>
                                    <Trash2 size={16} color="var(--text-secondary)" />
                                </div>
                            </div>
                        );
                    })}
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
                                borderTop: '1px solid var(--border-color-alpha)',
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
                                        <div
                                            onClick={(e) => toggleTaskCompleted(task.id, e)}
                                            style={{ cursor: 'pointer', flexShrink: 0 }}
                                        >
                                            <CheckCircle size={20} color="var(--accent-color)" />
                                        </div>
                                        <div className="todo-content">
                                            <div className="todo-title" style={{ textDecoration: 'line-through', color: 'var(--text-secondary)' }}>
                                                {task.title}
                                            </div>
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
        </>
    );
}
