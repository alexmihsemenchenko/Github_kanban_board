import { describe, it, expect } from "vitest";
import { isValidGitHubRepoUrl, getDaysAgo } from '../src/utils';

describe("isValidGitHubRepoUrl", () => {
  it("валидные ссылки", () => {
    expect(isValidGitHubRepoUrl("https://github.com/user/repo")).toBe(true);
    expect(isValidGitHubRepoUrl("https://github.com/user-name/repo_name")).toBe(
      true
    );
    expect(isValidGitHubRepoUrl("https://github.com/user/repo.git")).toBe(true);
    expect(isValidGitHubRepoUrl("https://github.com/user123/repo-123/")).toBe(
      true
    );
  });

  it("невалидные ссылки", () => {
    expect(isValidGitHubRepoUrl("http://github.com/user/repo")).toBe(false);
    expect(isValidGitHubRepoUrl("https://github.com/user")).toBe(false);
    expect(isValidGitHubRepoUrl("https://github.com/user/repo/extra")).toBe(
      false
    );
    expect(isValidGitHubRepoUrl("https://gitlab.com/user/repo")).toBe(false);
    expect(isValidGitHubRepoUrl("github.com/user/repo")).toBe(false);
    expect(isValidGitHubRepoUrl("")).toBe(false);
  });
});

describe("getDaysAgo", () => {
  it("сегодняшняя дата", () => {
    const today = new Date().toISOString();
    expect(getDaysAgo(today)).toBe("today");
  });

  it("несколько дней назад", () => {
    const now = new Date();
    const threeDaysAgo = new Date(
      now.getTime() - 3 * 24 * 60 * 60 * 1000
    ).toISOString();
    expect(getDaysAgo(threeDaysAgo)).toBe("3 day(s) ago");
  });

  it("будущая дата", () => {
    const now = new Date();
    const future = new Date(
      now.getTime() + 2 * 24 * 60 * 60 * 1000
    ).toISOString();
    // Будущая дата даст отрицательное число дней
    expect(getDaysAgo(future)).toBe("-2 day(s) ago");
  });
});
