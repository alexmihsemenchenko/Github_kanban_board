import { Issue } from "./Issue";
import { loadIssues, saveIssues } from "./issuesHandler";
import { init, renderIssues, renderRepoList } from "./issueRender";
import { isValidGitHubRepoUrl } from "./utils";
import "./issueDnD";

const repoInput = document.getElementById("repo-input") as HTMLInputElement;
const loadBtn = document.getElementById("load-btn") as HTMLButtonElement;
const error = document.getElementById("error") as HTMLParagraphElement;
init();
loadBtn.addEventListener("click", async () => {
  const url = repoInput.value.trim();

  // Сначала проверка на пустоту
  if (!url) {
    error.textContent = "Введите адрес GitHub-репозитория";
    return;
  }

  // Теперь проверка на валидный GitHub URL
  if (!isValidGitHubRepoUrl(url)) {
    console.warn("❌ Некорректный URL:", url);
    error.textContent =
      "Введите корректный адрес GitHub-репозитория (например, https://github.com/user/repo)";
    return; // <<< Сразу останавливаем выполнение!
  }

  // Если всё хорошо — идём дальше
  console.log("✅ Корректный URL:", url);
  error.textContent = "";

  // Парсим owner и repo
  const parts = url.split("/");
  const owner = parts[3];
  let repo = parts[4];

  if (repo.endsWith(".git")) {
    repo = repo.replace(".git", "");
  }

  const path = `${owner}/${repo}`;
  console.log("Путь:", path);

  try {
    const issues: Issue[] = await loadIssues(path);
    if (issues.length > 0) {
      saveIssues(path, issues);
      renderIssues(path);
      renderRepoList();
      repoInput.value = "";
    }
  } catch (err) {
    console.error("Ошибка загрузки issues:", err);
    error.textContent = "Не удалось загрузить задачи из репозитория.";
  }
});
