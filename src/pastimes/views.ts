import type { View } from '../ui/view.ts';
import { emberView } from './ember/view.ts';

export const views: Readonly<Record<string, View>> = { ember: emberView };
