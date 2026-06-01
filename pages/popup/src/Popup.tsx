import '@src/Popup.css';
import { useStorage, withErrorBoundary, withSuspense } from '@extension/shared';
import { exampleThemeStorage } from '@extension/storage';
import { cn, ErrorDisplay, LoadingSpinner } from '@extension/ui';

const notificationOptions = {
  type: 'basic',
  iconUrl: chrome.runtime.getURL('icon-34.png'),
  title: 'Injecting content script error',
  message: 'You cannot inject script here!',
} as const;

const Popup = () => {
  const { isLight } = useStorage(exampleThemeStorage);

  const injectContentScript = async () => {
    const [tab] = await chrome.tabs.query({ currentWindow: true, active: true });

    if (tab.url!.startsWith('about:') || tab.url!.startsWith('chrome:')) {
      chrome.notifications.create('inject-error', notificationOptions);
    }

    chrome.scripting
      .executeScript({
        target: { tabId: tab.id! },
        func: async () => {
          document
            .querySelector('ytd-button-renderer.ytd-video-description-transcript-section-renderer')
            .querySelector('span')
            .click();

          const awaitElement = selector =>
            new Promise(resolve => {
              const mutationObserver = new MutationObserver(() => {
                const object = document.querySelector(selector);

                if (document.querySelector(selector)) {
                  mutationObserver.disconnect();
                  resolve(object);
                }
              });

              mutationObserver.observe(document.body, {
                childList: true,
                subtree: true,
              });
            });

          const transcriptContainer = await awaitElement('yt-section-list-renderer');

          return [...transcriptContainer.querySelectorAll('.ytAttributedStringHost.ytAttributedStringLinkInheritColor')]
            .map(t => t.textContent)
            .join(' ');
        },
      })
      .then(async injectionResults => {
        for (const { result } of injectionResults) {
          await navigator.clipboard.writeText(result);
        }
      })
      .catch(err => {
        // Handling errors related to other paths
        if (err.message.includes('Cannot access a chrome:// URL')) {
          chrome.notifications.create('inject-error', notificationOptions);
        }
      });
  };

  return (
    <div className={cn('App', isLight ? 'bg-slate-50' : 'bg-gray-800')}>
      <header className={cn('h-100 flex-end flex flex-col', isLight ? 'text-gray-900' : 'text-gray-100')}>
        <h1>Nasakh</h1>
        <p>Copy transcripts from YouTube videos</p>
        <button
          className={cn('mt-4 rounded px-4 py-1 font-bold shadow hover:bg-gray-600', 'bg-gray-700 text-white')}
          onClick={injectContentScript}>
          Copy video transcript
        </button>
      </header>
    </div>
  );
};

export default withErrorBoundary(withSuspense(Popup, <LoadingSpinner />), ErrorDisplay);
