chrome.runtime.onInstalled.addListener(() => {
  console.log("Extension installed.");
});
function getJiraCookies(domain, callback) {
  chrome.cookies.getAll({ domain: domain }, function(cookies) {
    const cookieObj = {};
    cookies.forEach(cookie => {
      cookieObj[cookie.name] = cookie.value;
    });
    callback(cookieObj);
  });
}
function makeJiraApiCall(sprintName) {
  const domain = ".atlassian.net";
  const baseURl = "https://oneline.atlassian.net";
  getJiraCookies(domain, (cookies) => {
    const cookieString = Object.keys(cookies).map(item => `${item}=${cookies[item]}`).join(";");
    const apiUrl = "https://oneline.atlassian.net/rest/greenhopper/1.0/xboard/plan/v2/backlog/data?forceConsistency=true&operation=fetchBacklogData&rapidViewId=1323";
    // const apiUrl = baseURl + "/rest/api/3/dashboard";

    fetch(apiUrl, {
      thod: 'GET',
      headers: {
        "cookie": cookieString,
        "Accept": "application/json"
      }
    })
      .then(response => response.json())
      .then(data => {
        console.log("Jira API response: ", data);
        chrome.runtime.sendMessage({
          action: "jiraApiResponse", data: {
            sprintName,
            ...data
          }
        })
      })
      .catch(error => {
        console.error("Error calling Jira API: ", error);
      });
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "makeJiraApiCall") {
    makeJiraApiCall(message.data.sprintName);
    sendResponse({ status: "started" });
  }
  return true;
})
