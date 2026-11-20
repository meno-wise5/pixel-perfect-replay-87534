// Words that suggest the person may need urgent care rather than routine information.
const URGENT = /\b(chest pain|can'?t breathe|trouble breathing|faint(ed|ing)?|unconscious|heavy bleeding|bleeding (heavily|a lot)|suicid\w*|kill myself|harm myself|self[- ]harm|stroke|seizure)\b/i;
export const isUrgent = (text: string) => URGENT.test(text);
