import type { Sounds } from '../ui/hearing.ts';
import { bazaarSounds } from './bazaar/sounds.ts';
import { cipherSounds } from './cipher/sounds.ts';
import { emberSounds } from './ember/sounds.ts';
import { hamletSounds } from './hamlet/sounds.ts';
import { skirmishSounds } from './skirmish/sounds.ts';
import { statuteSounds } from './statute/sounds.ts';
import { tideSounds } from './tide/sounds.ts';
import { understudySounds } from './understudy/sounds.ts';

/** A pastime that is not listed is silent. */
export const sounds: Readonly<Record<string, Sounds>> = { ember: emberSounds, hamlet: hamletSounds, bazaar: bazaarSounds, tide: tideSounds, skirmish: skirmishSounds, statute: statuteSounds, cipher: cipherSounds, understudy: understudySounds };
