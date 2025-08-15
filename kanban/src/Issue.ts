export interface Issue {
  repo_url: string;
  id: number;
  title: string;
  number: number;
  created_at: string;
  user: {login: string};
  comments: number;
  column: "todo" | "inProgress" | "done";
}
