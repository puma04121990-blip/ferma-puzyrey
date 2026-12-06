const VK_APP_ID = '54692985';

function hasVkParent() {
  if (window.parent === window) return false;
  const launch = new URLSearchParams(location.search);
  if (launch.get('vk_app_id') === VK_APP_ID) return true;
  try {
    return /(^|\.)vk\.(ru|com)$/.test(new URL(document.referrer).hostname);
  } catch {
    return false;
  }
}

// VK hides the platform splash after VKWebAppInit. The game itself never waits
// on Bridge: its standalone launch and storage must work independently.
if (window.AndroidBridge || window.webkit?.messageHandlers?.VKWebAppClose || hasVkParent()) {
  import('./vendor/vk-bridge.min.js')
    .then(() => window.vkBridge.send('VKWebAppInit'))
    .catch(() => console.warn('[VK] Не удалось отправить сигнал запуска'));
}
