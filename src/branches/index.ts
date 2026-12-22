import type { ComponentType } from 'react';
import { Bagchal } from './bagchal/Bagchal';
import { Flags } from './flags/Flags';
import { Slide } from './slide/Slide';
import { Stars } from './stars/Stars';

export interface Branch {
  /** Also the address: /#slide opens it. */
  id: string;
  label: string;
  /** One line for people who can't see the drawing. */
  hint: string;
  /** Colour of its lamp, red, green and blue from 0 to 1. */
  lamp: readonly [number, number, number];
  Screen: ComponentType<ScreenProps>;
}

export interface ScreenProps {
  onClose: () => void;
}

/** What the summit tree opens. Add one here and another lamp lights, up to six. */
export const BRANCHES: Branch[] = [
  { id: 'slide', label: 'Slide', hint: 'A game: slide down the mountain and dodge what’s in the way', lamp: [0.5, 0.82, 1], Screen: Slide },
  { id: 'bagchal', label: 'Bagchal', hint: 'A board game: tigers against goats', lamp: [1, 0.56, 0.18], Screen: Bagchal },
  { id: 'stars', label: 'Stars', hint: 'My skills as constellations', lamp: [0.78, 0.68, 1], Screen: Stars },
  { id: 'flags', label: 'Flags', hint: 'Prayer flags with small facts about me', lamp: [0.42, 0.95, 0.66], Screen: Flags },
];
