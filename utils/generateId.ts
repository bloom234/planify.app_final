
let counter = 0;

export const generateId = (): string => {
  return `${Date.now()}-${counter++}`;
};
