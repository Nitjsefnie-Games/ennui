import type { View } from '../ui/view.ts';
import { bazaarView } from './bazaar/view.ts';
import { cipherView } from './cipher/view.ts';
import { emberView } from './ember/view.ts';
import { hamletView } from './hamlet/view.ts';
import { skirmishView } from './skirmish/view.ts';
import { statuteView } from './statute/view.ts';
import { tideView } from './tide/view.ts';
import { understudyView } from './understudy/view.ts';

export const views: Readonly<Record<string, View>> = { ember: emberView, hamlet: hamletView, bazaar: bazaarView, tide: tideView, skirmish: skirmishView, statute: statuteView, cipher: cipherView, understudy: understudyView };
