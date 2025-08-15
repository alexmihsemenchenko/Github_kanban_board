import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  loadIssues,
  saveIssues,
  saveUpdatedColumnToStorage,
} from "../src/issuesHandler";
import { Issue } from "../src/Issue";
import { StoredIssues } from "../src/stored";

// Мокаем глобальный fetch
(globalThis as any).fetch = vi.fn();

// Мокаем localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  clear: vi.fn(),
};
(globalThis as any).window = (globalThis as any).window || {};
(globalThis as any).window.localStorage = localStorageMock;
(globalThis as any).localStorage = localStorageMock; // <--- добавлено!

// Создаем глобальные объекты если их нет
if (typeof document === "undefined") {
  (globalThis as any).document = {
    getElementById: vi.fn(),
    querySelector: vi.fn(),
  };
}

Object.defineProperty((globalThis as any).window, "localStorage", {
  value: localStorageMock,
});

// Мокаем DOM
const mockErrorElement = {
  textContent: "",
};
(globalThis as any).document.getElementById = vi
  .fn()
  .mockReturnValue(mockErrorElement);

describe("issuesHandler", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Сбрасываем textContent
    mockErrorElement.textContent = "";
  });

  describe("loadIssues", () => {
    it("успешно загружает issues с GitHub API", async () => {
      const mockIssues = [
        {
          repository_url: "https://api.github.com/repos/user/repo",
          id: 1,
          title: "Test Issue 1",
          number: 1,
          created_at: "2024-01-15T10:00:00Z",
          user: { login: "testuser" },
          comments: 5,
        },
        {
          repository_url: "https://api.github.com/repos/user/repo",
          id: 2,
          title: "Test Issue 2",
          number: 2,
          created_at: "2024-01-16T10:00:00Z",
          user: { login: "testuser2" },
          comments: 0,
        },
      ];

      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValue(mockIssues),
      };

      (fetch as any).mockResolvedValue(mockResponse);

      const result = await loadIssues("user/repo");

      expect(fetch).toHaveBeenCalledWith(
        "https://api.github.com/repos/user/repo/issues?state=open"
      );
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        repo_url: "https://api.github.com/repos/user/repo",
        id: 1,
        title: "Test Issue 1",
        number: 1,
        created_at: "2024-01-15T10:00:00Z",
        user: { login: "testuser" },
        comments: 5,
        column: "todo",
      });
      expect(result[1].column).toBe("todo");
    });

    it("возвращает пустой массив при ошибке API", async () => {
      const mockResponse = {
        ok: false,
      };

      (fetch as any).mockResolvedValue(mockResponse);

      const result = await loadIssues("user/repo");

      expect(result).toEqual([]);
      expect(mockErrorElement.textContent).toBe("Error: No issues found");
    });

    it("обрабатывает сетевые ошибки", async () => {
      (fetch as any).mockRejectedValue(new Error("Network error"));

      const result = await loadIssues("user/repo");

      expect(result).toEqual([]);
      expect(mockErrorElement.textContent).toBe(
        "Network error or invalid repo path"
      );
    });

    it("обрабатывает ошибки парсинга JSON", async () => {
      const mockResponse = {
        ok: true,
        json: vi.fn().mockRejectedValue(new Error("Invalid JSON")),
      };

      (fetch as any).mockResolvedValue(mockResponse);

      const result = await loadIssues("user/repo");

      expect(result).toEqual([]);
      expect(mockErrorElement.textContent).toBe(
        "Network error or invalid repo path"
      );
    });
  });

  describe("saveIssues", () => {
    it("сохраняет новые issues в пустой localStorage", () => {
      localStorageMock.getItem.mockReturnValue(null);

      const issues: Issue[] = [
        {
          repo_url: "https://api.github.com/repos/user/repo",
          id: 1,
          title: "Test Issue",
          number: 1,
          created_at: "2024-01-15T10:00:00Z",
          user: { login: "testuser" },
          comments: 5,
          column: "todo",
        },
      ];

      saveIssues("user/repo", issues);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "repos",
        JSON.stringify([new StoredIssues("user/repo", issues)])
      );
    });

    it("добавляет новые issues к существующему репозиторию", () => {
      const existingIssues: Issue[] = [
        {
          repo_url: "https://api.github.com/repos/user/repo",
          id: 1,
          title: "Existing Issue",
          number: 1,
          created_at: "2024-01-15T10:00:00Z",
          user: { login: "testuser" },
          comments: 5,
          column: "todo",
        },
      ];

      const newIssues: Issue[] = [
        {
          repo_url: "https://api.github.com/repos/user/repo",
          id: 2,
          title: "New Issue",
          number: 2,
          created_at: "2024-01-16T10:00:00Z",
          user: { login: "testuser2" },
          comments: 0,
          column: "todo",
        },
      ];

      const existingData = [new StoredIssues("user/repo", existingIssues)];
      localStorageMock.getItem.mockReturnValue(JSON.stringify(existingData));

      saveIssues("user/repo", newIssues);

      const expectedData = [
        new StoredIssues("user/repo", [...existingIssues, ...newIssues]),
      ];
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "repos",
        JSON.stringify(expectedData)
      );
    });

    it("не добавляет дублирующиеся issues", () => {
      const existingIssues: Issue[] = [
        {
          repo_url: "https://api.github.com/repos/user/repo",
          id: 1,
          title: "Existing Issue",
          number: 1,
          created_at: "2024-01-15T10:00:00Z",
          user: { login: "testuser" },
          comments: 5,
          column: "todo",
        },
      ];

      const duplicateIssues: Issue[] = [
        {
          repo_url: "https://api.github.com/repos/user/repo",
          id: 1, // Тот же ID
          title: "Duplicate Issue",
          number: 1,
          created_at: "2024-01-15T10:00:00Z",
          user: { login: "testuser" },
          comments: 5,
          column: "todo",
        },
      ];

      const existingData = [new StoredIssues("user/repo", existingIssues)];
      localStorageMock.getItem.mockReturnValue(JSON.stringify(existingData));

      saveIssues("user/repo", duplicateIssues);

      // Должен остаться только оригинальный issue
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "repos",
        JSON.stringify(existingData)
      );
    });

    it("добавляет новый репозиторий к существующим", () => {
      const existingData = [new StoredIssues("user/repo1", [])];
      localStorageMock.getItem.mockReturnValue(JSON.stringify(existingData));

      const newIssues: Issue[] = [
        {
          repo_url: "https://api.github.com/repos/user/repo2",
          id: 1,
          title: "New Repo Issue",
          number: 1,
          created_at: "2024-01-15T10:00:00Z",
          user: { login: "testuser" },
          comments: 5,
          column: "todo",
        },
      ];

      saveIssues("user/repo2", newIssues);

      const expectedData = [
        existingData[0],
        new StoredIssues("user/repo2", newIssues),
      ];
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "repos",
        JSON.stringify(expectedData)
      );
    });
  });

  describe("saveUpdatedColumnToStorage", () => {
    beforeEach(() => {
      // Мокаем DOM элементы
      const mockMovingElement = {
        dataset: { id: "123" },
        closest: vi.fn(),
      } as any;

      const mockPlaceholder = {
        closest: vi.fn().mockReturnValue({
          dataset: { column: "inProgress" },
          querySelector: vi.fn().mockReturnValue({
            querySelectorAll: vi
              .fn()
              .mockReturnValue([
                { getAttribute: vi.fn().mockReturnValue("123") },
                { getAttribute: vi.fn().mockReturnValue("456") },
              ]),
          }),
        }),
      } as any;

      // Мокаем document.querySelector для placeholder
      (globalThis as any).document.querySelector = vi
        .fn()
        .mockReturnValue(mockPlaceholder);
    });

    it("обновляет column для issue", () => {
      const existingIssues: Issue[] = [
        {
          repo_url: "https://api.github.com/repos/user/repo",
          id: 123,
          title: "Test Issue",
          number: 1,
          created_at: "2024-01-15T10:00:00Z",
          user: { login: "testuser" },
          comments: 5,
          column: "todo",
        },
      ];

      const existingData = [new StoredIssues("user/repo", existingIssues)];
      localStorageMock.getItem
        .mockReturnValueOnce("user/repo") // currentRepo
        .mockReturnValueOnce(JSON.stringify(existingData)); // repos

      const mockMovingElement = {
        dataset: { id: "123" },
        closest: vi.fn(),
      } as any;

      const mockPlaceholder = {
        closest: vi.fn().mockReturnValue({
          dataset: { column: "inProgress" },
          querySelector: vi.fn().mockImplementation((selector: string) => {
            if (selector === ".content-wrapper") {
              return {
                querySelectorAll: vi.fn().mockReturnValue([
                  {
                    getAttribute: vi.fn().mockReturnValue("123"),
                    classList: {
                      contains: vi
                        .fn()
                        .mockImplementation((className: string) => {
                          if (className === "issue-content") return true;
                          if (className === "emptySectionHiddenIssue")
                            return false;
                          return false;
                        }),
                    },
                  },
                ]),
              };
            }
            return null;
          }),
        }),
      } as any;

      saveUpdatedColumnToStorage(mockMovingElement, mockPlaceholder);

      // Проверяем, что issue обновился
      // Добавим вывод для отладки
      // eslint-disable-next-line no-console
      console.log("setItem calls:", localStorageMock.setItem.mock.calls);
      expect(localStorageMock.setItem).toHaveBeenCalled();
      const savedDataRaw = localStorageMock.setItem.mock.calls[0][1];
      const savedData = JSON.parse(savedDataRaw);
      // savedData[0].issues[0].column должно быть "inProgress"
      // Но если это объект, а не класс, то просто сравним по ключу
      expect(savedData[0].issues[0].column).toBe("inProgress");
    });

    it("не обновляет localStorage при отсутствии id", () => {
      const mockMovingElement = {
        dataset: {}, // Нет id
        closest: vi.fn(),
      } as any;

      const mockPlaceholder = {
        closest: vi.fn(),
      } as any;

      saveUpdatedColumnToStorage(mockMovingElement, mockPlaceholder);

      expect(localStorageMock.setItem).not.toHaveBeenCalled();
    });

    it("не обновляет localStorage при отсутствии column", () => {
      const mockMovingElement = {
        dataset: { id: "123" },
        closest: vi.fn(),
      } as any;

      const mockPlaceholder = {
        closest: vi.fn().mockReturnValue({
          dataset: {}, // Нет column
        }),
      } as any;

      saveUpdatedColumnToStorage(mockMovingElement, mockPlaceholder);

      expect(localStorageMock.setItem).not.toHaveBeenCalled();
    });

    it("не обновляет localStorage при отсутствии currentRepo", () => {
      localStorageMock.getItem.mockReturnValue(null); // currentRepo

      const mockMovingElement = {
        dataset: { id: "123" },
        closest: vi.fn(),
      } as any;

      const mockPlaceholder = {
        closest: vi.fn().mockReturnValue({
          dataset: { column: "inProgress" },
        }),
      } as any;

      saveUpdatedColumnToStorage(mockMovingElement, mockPlaceholder);

      expect(localStorageMock.setItem).not.toHaveBeenCalled();
    });

    it("не обновляет localStorage при отсутствии repos", () => {
      localStorageMock.getItem
        .mockReturnValueOnce("user/repo") // currentRepo
        .mockReturnValueOnce(null); // repos

      const mockMovingElement = {
        dataset: { id: "123" },
        closest: vi.fn(),
      } as any;

      const mockPlaceholder = {
        closest: vi.fn().mockReturnValue({
          dataset: { column: "inProgress" },
        }),
      } as any;

      saveUpdatedColumnToStorage(mockMovingElement, mockPlaceholder);

      expect(localStorageMock.setItem).not.toHaveBeenCalled();
    });
  });
});
