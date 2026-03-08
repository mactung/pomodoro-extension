import React from 'react';
import { X } from 'lucide-react';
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

    return (
        <div className="card">
            <div className="card-title">
                {t('block_website')}
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {t('block_desc')}
            </p>

            <div className="block-list" style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
                {blocklist.map((domain, index) => (
                    <div key={index} className="block-item">
                        {domain}
                        <X size={14} style={{ cursor: 'pointer' }} onClick={() => {
                            saveBlocklist(blocklist.filter((_, i) => i !== index));
                        }} />
                    </div>
                ))}
            </div>

            <form className="add-todo" onSubmit={(e) => {
                e.preventDefault();
                const val = e.target.elements.domain.value.trim();
                if (val && !blocklist.includes(val)) {
                    saveBlocklist([...blocklist, val]);
                    e.target.reset();
                }
            }}>
                <input name="domain" type="text" className="add-input" placeholder={t('block_placeholder')} />
                <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px' }}>{t('add')}</button>
            </form>
        </div>
    );
}
