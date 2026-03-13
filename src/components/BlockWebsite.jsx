import React from 'react';
import { Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function BlockWebsite({ blocklist, setBlocklist }) {
    const { t } = useTranslation();

    const saveBlocklist = (newList) => {
        setBlocklist(newList);
        if (typeof chrome !== 'undefined' && chrome.storage) {
            chrome.storage.local.set({ blocklist: newList }, () => {
                // Notify background to re-apply rules if Pomodoro is active
                chrome.runtime.sendMessage({ type: 'UPDATE_BLOCKLIST' });
            });
        } else {
            localStorage.setItem('blocklist', JSON.stringify(newList));
        }
    };

    const parseDomain = (input) => {
        try {
            const urlString = input.startsWith('http') ? input : `https://${input}`;
            const url = new URL(urlString);
            return url.hostname.replace(/^www\./, '');
        } catch (e) {
            return null;
        }
    };

    const toggleStatus = (index) => {
        const newList = [...blocklist];
        // Handle legacy strings safely
        if (typeof newList[index] === 'string') {
           newList[index] = { domain: newList[index], enabled: false };
        } else {
           newList[index] = { ...newList[index], enabled: !newList[index].enabled };
        }
        saveBlocklist(newList);
    };

    const removeDomain = (index) => {
        saveBlocklist(blocklist.filter((_, i) => i !== index));
    };

    const handleAdd = (e) => {
        e.preventDefault();
        const val = e.target.elements.domain.value.trim();
        if (!val) return;

        const cleanDomain = parseDomain(val);
        if (!cleanDomain) return; // Ignore invalid

        // Check exact domain exists
        const exists = blocklist.some(item => {
            const d = typeof item === 'string' ? item : item.domain;
            return d === cleanDomain;
        });

        if (!exists) {
            saveBlocklist([...blocklist, { domain: cleanDomain, enabled: true }]);
            e.target.reset();
        } else {
            e.target.reset();
        }
    };

    return (
        <div className="card">
            <div className="card-title">
                {t('block_website')}
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {t('block_desc')}
            </p>

            <div className="block-list-container" style={{ marginTop: '0.75rem', marginBottom: '0.75rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {blocklist.map((item, index) => {
                    const domain = typeof item === 'string' ? item : item.domain;
                    const enabled = typeof item === 'string' ? true : item.enabled;
                    return (
                        <div key={index} style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            background: 'rgba(255, 255, 255, 0.05)', padding: '8px 12px', borderRadius: '8px',
                            opacity: enabled ? 1 : 0.6,
                            transition: 'opacity 0.2s'
                        }}>
                            <span style={{ fontSize: '0.9rem', color: enabled ? 'var(--text-primary)' : 'var(--text-secondary)', textDecoration: enabled ? 'none' : 'line-through' }}>
                                {domain}
                            </span>
                            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                <div onClick={() => toggleStatus(index)} style={{ cursor: 'pointer', display: 'flex' }} title={enabled ? "Disable" : "Enable"}>
                                    {enabled ? <ToggleRight size={24} color="var(--accent-color)" /> : <ToggleLeft size={24} color="var(--text-secondary)" />}
                                </div>
                                <Trash2 size={16} style={{ cursor: 'pointer', color: 'var(--text-secondary)', transition: 'color 0.2s' }} 
                                        onMouseEnter={(e) => e.currentTarget.style.color = 'var(--danger-color)'}
                                        onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
                                        onClick={() => removeDomain(index)} title="Remove" />
                            </div>
                        </div>
                    );
                })}
            </div>

            <form className="add-todo" onSubmit={handleAdd}>
                <input name="domain" type="text" className="add-input" placeholder={t('block_placeholder')} />
                <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px' }}>{t('add')}</button>
            </form>
        </div>
    );
}
