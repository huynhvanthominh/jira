document.getElementById("getJiraData").addEventListener("click", function() {
  const sprintName = document.getElementById("sprintName").value;
  chrome.runtime.sendMessage({
    action: "makeJiraApiCall", data: {
      sprintName
    }
  });
});

function exportToExcel(data) {
  const sprint = data.sprints.find(item => item.name === data.sprintName)
  const stories = [];
  if (!sprint) {
    alert("Sprint not found! Please select in: " + data.sprints.map(item => item.name).join(","));
    return;
  }
  const dataFilter = data.issues.filter(item => sprint.issuesIds.includes(item.id));
  dataFilter.filter(item => ['Story', 'Improvement', 'Bug'].includes(item.typeName)).forEach(item => {
    stories.push({
      item,
      subItems: [],
    })
  })
  dataFilter.filter((item) => ["Sub-Imp"].includes(item.typeName)).forEach(item => {
    const parentId = item.parentId;
    const findInex = stories.findIndex(item => item.item.id === parentId);
    if (findInex >= 0) {
      stories[findInex].subItems.push(item)
    }
  })
  const dataRender = [];
  stories.forEach(story => {
    story.subItems.forEach(item => {
      dataRender.push({
        key: item.key,
        StoryLink: `https://oneline.atlassian.net/browse/${story.item.key}`,
        Story: `${story.item.key} - ${story.item.summary}`,
        SubLink: `https://oneline.atlassian.net/browse/${item.key}`,
        Sub: `${item.key} - ${item.summary}`,
        Time: (item.trackingStatistic?.statFieldValue?.value ?? 0) / 60 / 60
      })
    })
  })
  let key = '';
  const ws = XLSX.utils.json_to_sheet(dataRender.map(item => {
    const result = {
      "User Story": key != item.key ? item.Story : '',
      "Sub Task": item.Sub,
      "Time Estimate(h)": item.Time,
      "Time Remaining(h)": item.Time,
    }
    if (key != item.key) {
      key = item.key;
    }
    for (let i = 0; i < 14; i++) {
      result[`Day ${i + 1}`] = ""
    }
    return result;
  }));
  dataRender.forEach((item, index) => {
    const cellAddressStory = `A${index + 2}`;
    const cellStory = ws[cellAddressStory];
    if (cellStory) {
      ws[cellAddressStory].f = `HYPERLINK("${item.StoryLink}", "${item.Story}")`;
    }
    const cellAddressSubTask = `B${index + 2}`;
    const cellSubTask = ws[cellAddressSubTask];
    if (cellSubTask) {
      ws[cellAddressSubTask].f = `HYPERLINK("${item.SubLink}", "${item.Sub}")`;
    }

    const rowCells = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'Q', 'P', 'Q'];
    rowCells.forEach(cell => {
      const cellAddress = `${cell}${index + 2}`;
      const cellStyle = ws[cellAddress].s || {};
      cellStyle.fill = { fgColor: { rgb: "ff0000" } };
      ws[cellAddress].s = cellStyle;
    });
  })
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Jira Data");
  const wbout = XLSX.write(wb, { bookType: "xlsx", type: "binary" });
  const buffer = new ArrayBuffer(wbout.length);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < wbout.length; i++) {
    view[i] = wbout.charCodeAt(i) & 0xff;
  }
  const blob = new Blob([buffer], { type: "application/octet-stream" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "jira_data.xlsx";
  link.click();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "jiraApiResponse" && message.data) {
    exportToExcel(message.data);
  }
});
