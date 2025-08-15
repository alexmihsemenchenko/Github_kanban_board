import { Issue } from "./Issue";
import { StoredIssues } from "./stored";

export async function loadIssues(path: string): Promise<Issue[]> {
  const error = document.getElementById("error") as HTMLParagraphElement;

  try {
    
  
  const response = await fetch(
    `https://api.github.com/repos/${path}/issues?state=open`
  );

  if (!response.ok) {
    error.textContent = "Error: No issues found";
    return [];
  }
  const data = await response.json();

    const issues: Issue[] = data.map((item: any) => ({
      repo_url:item.repository_url,
      id: item.id,
      title: item.title,
      number: item.number,
      created_at: item.created_at,
      user: {login: item.user.login} ,
      comments: item.comments,
      column: "todo"
    }));
    console.log(issues, "issues");
    return issues;

  } catch (err) {
    error.textContent = "Network error or invalid repo path";
    return [];
  }
  
}





export function saveIssues(repo: string, newIssues: Issue[]) {
  let data = [];
  const storedIssues = localStorage.getItem("repos");
  
  if (storedIssues) {
    data = JSON.parse(storedIssues);
  } 
  const existingRepo = data.find((entry: StoredIssues) => entry.repo === repo);

  if (existingRepo) {
    const existingIds = new Set(existingRepo.issues.map((issue: Issue) => issue.id));
    const uniqueNewIssues = newIssues.filter((issue: Issue) => !existingIds.has(issue.id));
    if(uniqueNewIssues.length > 0) {
      existingRepo.issues = [...existingRepo.issues, ...uniqueNewIssues];
    }
  }else{
    const stored = new StoredIssues(repo, newIssues);
    data.push(stored);
     console.log("[data]",data );
  }
  
  
 
  localStorage.setItem("repos", JSON.stringify(data));
}

export const saveUpdatedColumnToStorage = (movingElement: HTMLElement, placeholder: HTMLElement) => {
  const id = Number(movingElement.dataset.id);
  const columnEl = placeholder.closest(".column") as HTMLElement;
  const newColumn = columnEl?.dataset.column;

  if (!id || !newColumn) return;

  const repo = localStorage.getItem("currentRepo");
  if (!repo) return;

  const stored = localStorage.getItem("repos");
  if (!stored) return;

  const data: StoredIssues[] = JSON.parse(stored);
  const repoData = data.find((r) => r.repo === repo);
  if (!repoData) return;

  const issueToMove = repoData.issues.find((i: Issue) => i.id === id);
  if (!issueToMove) return;

  // 1. Обновим column
  issueToMove.column = newColumn as Issue["column"];

  // 2. Соберем новые ID из DOM в этой колонке
  const wrapper = columnEl.querySelector(".content-wrapper");
  if (!wrapper) return;

  const sortedIds = Array.from(wrapper.querySelectorAll(".issue-content"))
    .filter(
      (el) =>
        el.classList.contains("issue-content") &&
        !el.classList.contains("emptySectionHiddenIssue")
    )
    .map((el) => Number(el.getAttribute("data-id")));

  // 3. Обновим порядок issues в массиве repoData.issues
  const otherIssues = repoData.issues.filter((i) => i.column !== newColumn);
  const reordered = sortedIds
    .map((id) => repoData.issues.find((i) => i.id === id))
    .filter((i): i is Issue => !!i);

  repoData.issues = [...otherIssues, ...reordered];

  localStorage.setItem("repos", JSON.stringify(data));
};



