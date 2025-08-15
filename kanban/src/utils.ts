// Проверка URL
export function isValidGitHubRepoUrl(url: string): boolean {
  const regex = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?(\.git)?$/;
  return regex.test(url);
}


export function getDaysAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor(
    (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diff === 0 ? "today" : `${diff} day(s) ago`;
}
