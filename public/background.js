// Background script — website blocker for Pomodoro focus sessions

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'START_POMODORO') {
    enableBlocker();
    if (request.duration) {
      chrome.alarms.create('pomodoro_end', { delayInMinutes: request.duration / 60 });
    }
    sendResponse({ status: 'started' });
  } else if (request.type === 'STOP_POMODORO') {
    disableBlocker();
    chrome.alarms.clear('pomodoro_end');
    sendResponse({ status: 'stopped' });
  } else if (request.type === 'UPDATE_BLOCKLIST') {
    // Re-apply rules immediately if a Pomodoro session is currently active
    chrome.alarms.get('pomodoro_end', (alarm) => {
      if (alarm && alarm.scheduledTime > Date.now()) {
        enableBlocker(); // read fresh blocklist from storage and rebuild rules
      }
    });
    sendResponse({ status: 'updated' });
  }
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'pomodoro_end') {
    disableBlocker();
  }
});

async function enableBlocker() {
  if (!chrome.declarativeNetRequest) return;
  const data = await chrome.storage.local.get(['blocklist']);
  const blocklist = data.blocklist || [
    { domain: 'facebook.com', enabled: true },
    { domain: 'youtube.com', enabled: true },
    { domain: 'twitter.com', enabled: true },
    { domain: 'instagram.com', enabled: true }
  ];

  const activeDomains = [];
  blocklist.forEach(item => {
    if (typeof item === 'string') {
      activeDomains.push(item);
    } else if (item.enabled) {
      activeDomains.push(item.domain);
    }
  });

  const rules = activeDomains.map((domain, index) => {
    // Strip http/https and www or similar
    let cleanDomain = domain.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    return {
      id: index + 1,
      priority: 1,
      action: { type: 'redirect', redirect: { extensionPath: '/block.html' } },
      condition: { urlFilter: `||${cleanDomain}`, resourceTypes: ['main_frame'] }
    };
  });

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: Array.from({ length: 100 }, (_, i) => i + 1), // max 100 dynamic
    addRules: rules
  });
}

async function disableBlocker() {
  if (!chrome.declarativeNetRequest) return;
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: Array.from({ length: 100 }, (_, i) => i + 1)
  });
}
