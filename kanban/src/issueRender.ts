import { StoredIssues } from "./stored";
import { getDaysAgo } from "./utils";
import { issueDnD, processEmptySections } from "./issueDnD";

export function renderIssues(repo: string) {
  const stored = localStorage.getItem("repos");
  if (!stored) return;

  const repos: StoredIssues[] = JSON.parse(stored);
  const issues = repos.find((repoObj) => repoObj.repo === repo)?.issues || [];

  const columns = {
    todo: document.querySelector("#todo .content-wrapper") as HTMLDivElement,
    inProgress: document.querySelector(
      "#in-progress .content-wrapper"
    ) as HTMLDivElement,
    done: document.querySelector("#done .content-wrapper") as HTMLDivElement,
  };

  // Очистим все колонки
  Object.values(columns).forEach((column) => {
    column.innerHTML = "";
  });

  // Отрисуем задачи по колонкам и в порядке из localStorage
  issues.forEach((issue) => {
    const el = document.createElement("div");
    el.innerHTML = `
      <div 
        class="issue-content" 
        data-id="${issue.id}" 
        draggable="true"
      >
        <div class="issue">
          <p class="issue-title"><b>${issue.title}</b></p>
          <p>#${issue.number} opened ${getDaysAgo(issue.created_at)}</p>
          <p>${issue.user.login} | Comments: ${issue.comments}</p>    
        </div>
      </div>
    `;

    const issueElement = el.firstElementChild as HTMLDivElement;

    const container =
      issue.column === "todo"
        ? columns.todo
        : issue.column === "inProgress"
        ? columns.inProgress
        : columns.done;

    container.appendChild(issueElement);
  });

  localStorage.setItem("currentRepo", repo);

  // Восстанавливаем processEmptySections
  processEmptySections();

  // Вызываем issueDnD после создания всех элементов
  issueDnD();
}

export function renderRepoList() {
  const stored = localStorage.getItem("repos");
  const currentRepo = localStorage.getItem("currentRepo");
  console.log("[stored]", stored);
  const repoList = document.getElementById("repo-list") as HTMLUListElement;
  if (!stored) {
    return;
  }
  const repos: [StoredIssues] = JSON.parse(stored);
  repoList.innerHTML = "";
  repos.forEach((repoObj) => {
    const li = document.createElement("li");
    li.textContent = repoObj.repo;
    li.style.cursor = "pointer";
    if (repoObj.repo === currentRepo) {
      li.classList.add("active-repo");
    }
    li.addEventListener("click", () => {
      renderIssues(repoObj.repo);

      repoList.querySelector(".active-repo")?.classList.remove("active-repo");
      li.classList.add("active-repo");
      localStorage.setItem("currentRepo", repoObj.repo);
    });
    repoList.appendChild(li);
  });
}

export function init() {
  renderRepoList();
  renderIssues(localStorage.getItem("currentRepo") || "");
}
