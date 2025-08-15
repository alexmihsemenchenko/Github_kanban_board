export function processEmptySections() {
  document.querySelectorAll(".content-wrapper").forEach((section) => {
    // Удаляем все старые заглушки
    section
      .querySelectorAll(".emptySectionHiddenIssue")
      .forEach((el) => el.remove());
    // Если нет ни одной задачи — добавляем заглушку
    if (
      !section.querySelector(".issue-content:not(.emptySectionHiddenIssue)")
    ) {
      const emptySectionHiddenIssue = document.createElement("div");
      emptySectionHiddenIssue.classList.add(
        "issue-content",
        "emptySectionHiddenIssue"
      );
      section.appendChild(emptySectionHiddenIssue);
    }
  });
}

import {
  initialMovingElementPageXY,
  shifts,
  moveAt,
  isAbove,
  getElementBelow,
} from "./initDnD";
import { saveUpdatedColumnToStorage } from "./issuesHandler";

export function issueDnD() {
  let currentDroppable: HTMLElement | null = null;
  let placeholder: HTMLElement;
  let isDraggingStarted = false;
  let movingElement: HTMLElement;

  const createPlaceholder = () => {
    placeholder = document.createElement("div");
    placeholder.classList.add("placeholder");
    movingElement.parentNode?.insertBefore(placeholder, movingElement);
  };

  const onMouseMove = (event: MouseEvent) => {
    if (!isDraggingStarted) {
      isDraggingStarted = true;
      createPlaceholder();
      Object.assign(movingElement.style, {
        position: "absolute",
        zIndex: 1000,
        left: `${initialMovingElementPageXY.x}px`,
        top: `${initialMovingElementPageXY.y}px`,
      });
    }

    moveAt(movingElement, event.pageX, event.pageY);

    const elementBelow = getElementBelow(movingElement, "by-center");
    if (!elementBelow) return;

    const droppableBelow = elementBelow.closest(
      ".issue-content"
    ) as HTMLElement;
    if (currentDroppable !== droppableBelow) {
      currentDroppable = droppableBelow;

      if (currentDroppable) {
        const insertBefore =
          !isAbove(movingElement, currentDroppable) ||
          currentDroppable.classList.contains("emptySectionHiddenIssue");

        currentDroppable.parentNode?.insertBefore(
          placeholder,
          insertBefore ? currentDroppable : currentDroppable.nextSibling
        );
      }
    }
  };

  const setMovingElement = (event: MouseEvent) => {
    movingElement = event.target as HTMLElement;
    if (!movingElement.classList.contains("issue-content")) {
      movingElement = movingElement.closest(".issue-content") as HTMLElement;
    }
  };

  const onMouseUp = () => {
    if (!isDraggingStarted) {
      document.removeEventListener("mousemove", onMouseMove);
      movingElement.onmouseup = null;
      return;
    }

    // Переместить в DOM
    placeholder?.parentNode?.insertBefore(movingElement, placeholder);

    // Сбросить стили
    Object.assign(movingElement.style, {
      position: "static",
      left: "auto",
      top: "auto",
      zIndex: "auto",
      transform: "none",
    });

    // Обновить localStorage
    saveUpdatedColumnToStorage(movingElement, placeholder);

    // Очистка
    document.removeEventListener("mousemove", onMouseMove);
    isDraggingStarted = false;
    placeholder && placeholder.parentNode?.removeChild(placeholder);
    movingElement.onmouseup = null;
    movingElement = null!;
    processEmptySections();
  };

  const onMouseDown = (event: MouseEvent) => {
    setMovingElement(event);
    if (!movingElement) return;
    shifts.set(event.clientX, event.clientY, movingElement);
    initialMovingElementPageXY.set(movingElement);
    document.addEventListener("mousemove", onMouseMove);
    movingElement.onmouseup = onMouseUp;
  };

  // Привязываем обработчики к существующим элементам при загрузке
  window.addEventListener("load", () => {
    attachDnDHandlers();
  });

  // Функция для привязки обработчиков DnD к элементам
  function attachDnDHandlers() {
    for (const draggableElement of document.querySelectorAll(
      ".issue-content"
    ) as NodeListOf<HTMLElement>) {
      draggableElement.onmousedown = onMouseDown;
      draggableElement.ondragstart = () => false;
    }
  }

  // Привязываем обработчики к текущим элементам
  attachDnDHandlers();
}
