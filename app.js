"use strict";

const state = { articles: [], source: "全部", query: "" };
const $ = (selector) => document.querySelector(selector);
const dateFormat = new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" });
const timeFormat = new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });

function visibleArticles() {
  return state.articles.filter((item) => (state.source === "全部" || item.source === state.source) &&
    `${item.title} ${item.summary} ${item.source}`.toLowerCase().includes(state.query));
}

function renderFilters(sources) {
  const container = $("#filters");
  container.replaceChildren();
  for (const name of ["全部", ...sources]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.classList.toggle("active", state.source === name);
    button.setAttribute("aria-pressed", String(state.source === name));
    button.addEventListener("click", () => { state.source = name; renderFilters(sources); renderArticles(); });
    container.append(button);
  }
}

function renderArticles() {
  const container = $("#articles");
  container.replaceChildren();
  const articles = visibleArticles();
  if (!articles.length) {
    const message = document.createElement("p");
    message.className = "empty";
    message.textContent = "沒有符合條件的動態，試試其他關鍵字或來源。";
    container.append(message);
    return;
  }
  for (const item of articles) {
    const link = document.createElement("a");
    link.className = "card";
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const top = document.createElement("div");
    top.className = "card-top";
    const source = document.createElement("span");
    source.className = "source";
    source.textContent = item.source;
    const time = document.createElement("time");
    time.textContent = item.published ? dateFormat.format(new Date(item.published)) : "日期未知";
    if (item.published) time.dateTime = item.published;
    top.append(source, time);
    const title = document.createElement("h3");
    title.textContent = item.title;
    const summary = document.createElement("p");
    summary.textContent = item.summary || "閱讀原文，了解更多資訊。";
    const bottom = document.createElement("div");
    bottom.className = "card-bottom";
    bottom.textContent = "閱讀原文";
    const arrow = document.createElement("span");
    arrow.textContent = "↗";
    bottom.append(arrow);
    link.append(top, title, summary, bottom);
    container.append(link);
  }
}

async function load() {
  try {
    const response = await fetch("data/news.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    state.articles = data.articles;
    $("#article-count").textContent = data.articles.length;
    $("#source-count").textContent = data.sources.filter((source) => source.ok).length;
    $("#updated").textContent = timeFormat.format(new Date(data.updated));
    const failed = data.sources.filter((source) => !source.ok).map((source) => source.name);
    $("#source-status").textContent = failed.length ? `以下來源本次更新失敗：${failed.join("、")}。` : "";
    renderFilters(data.sources.map((source) => source.name));
    renderArticles();
  } catch (error) {
    $("#articles").textContent = `載入失敗：${error.message}。請稍後再試。`;
    $("#updated").textContent = "更新失敗";
  }
}

$("#search").addEventListener("input", (event) => {
  state.query = event.target.value.trim().toLowerCase();
  renderArticles();
});

async function loadAnalysis() {
  const result = $("#analysis-result");
  try {
    const response = await fetch("data/analysis.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!data.content) {
      result.textContent = data.warning || "目前沒有可用的分析。";
      return;
    }
    const warning = data.warning ? `${data.warning}\n\n` : "";
    result.textContent = `${warning}分析時間：${timeFormat.format(new Date(data.updated))}（台北時間）\n\n${data.content}`;
    const sources = $("#analysis-sources");
    const heading = document.createElement("strong");
    heading.textContent = "分析參考資料";
    sources.append(heading);
    const list = document.createElement("ol");
    for (const article of data.articles) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = article.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = `${article.source} · ${article.title}`;
      item.append(link);
      list.append(item);
    }
    sources.append(list);
  } catch (error) {
    result.textContent = `分析資料暫時無法載入（${error.message}），請稍後再試。`;
  }
}

load();
loadAnalysis();
