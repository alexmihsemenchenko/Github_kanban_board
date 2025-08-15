

export const initialMovingElementPageXY = {
  x: 0,
  y: 0,

  set: (movingElement: HTMLElement) => {
    const rect = movingElement.getBoundingClientRect();
    initialMovingElementPageXY.x = rect.x + window.scrollX;
    initialMovingElementPageXY.y = rect.y + window.scrollY;
  },
};

export const shifts = {
  shiftX: 0,
  shiftY: 0,
  set: (clientX: number, clientY: number, movingElement: HTMLElement) => {
    shifts.shiftX = clientX - movingElement.getBoundingClientRect().left;
    shifts.shiftY = clientY - movingElement.getBoundingClientRect().top;
  },
};

export const moveAt = (element: HTMLElement, pageX: number, pageY: number) => {
  element.style.transform = `translate(
        ${pageX - initialMovingElementPageXY.x - shifts.shiftX}px, 
        ${
          pageY - initialMovingElementPageXY.y - shifts.shiftY
        }px)`;
};

export const getElementCoordinates = (
  node: HTMLElement,
  searchCoordsBy: string
) => {
  const rect = node.getBoundingClientRect();
  return {
    top:
      searchCoordsBy == "by-center"
        ? rect.top + rect.height / 2
        : rect.top + 10,
    left: rect.left + rect.width / 2,
  };
};

export const isAbove = (NodeA: HTMLElement, NodeB: HTMLElement) => {
  const rectA = NodeA.getBoundingClientRect();
  const rectB = NodeB.getBoundingClientRect();
  return rectA.top + rectA.height / 2 < rectB.top + rectB.height / 2;
};

// export const isRight = (NodeA: HTMLElement, NodeB: HTMLElement) => {
//   const rectA = NodeA.getBoundingClientRect();
//   const rectB = NodeB.getBoundingClientRect();
//   return rectA.left + rectA.width / 2 < rectB.left + rectB.width / 2;
// };

export const getElementBelow = (
  movingElement: HTMLElement,
  searchCoordsBy: string
) => {
  const movingElementCenter = getElementCoordinates(
    movingElement,
    searchCoordsBy
  );
  movingElement.hidden = true;
  let elementBelow = document.elementFromPoint(
    movingElementCenter.left,
    movingElementCenter.top
  );
  movingElement.hidden = false;
  return elementBelow === null ? movingElement : elementBelow;
};
