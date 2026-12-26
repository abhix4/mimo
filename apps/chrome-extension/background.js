chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getManifest().homepage_url });
});
