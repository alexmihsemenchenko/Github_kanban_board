import { Issue } from "./Issue";

export class StoredIssues {
  constructor(public repo: string, public issues: Issue[]) {}
}
