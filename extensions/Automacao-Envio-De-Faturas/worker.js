chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if(msg.action === "processarCliente") {
    chrome.tabs.create({ url: msg.url });
  }
});
