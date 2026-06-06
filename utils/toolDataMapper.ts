import { ToolData } from '../types';

const FUNCTION_NAME_TO_TOOL_TYPE: Record<string, ToolData['type']> = {
  create_planner: 'planner',
  create_flashcards: 'flashcards',
  create_quiz: 'quiz',
  create_notes: 'notes',
  create_mindmap: 'mindmap',
};

export const mapFunctionCallToToolData = (
  functionName: string,
  args: Record<string, unknown>
): ToolData | undefined => {
  const type = FUNCTION_NAME_TO_TOOL_TYPE[functionName];
  if (!type) return undefined;
  return { type, data: args } as ToolData;
};
