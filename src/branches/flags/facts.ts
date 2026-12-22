/** The five colours of a prayer flag line, and one of my own. */
export type Cloth = 'sky' | 'blue' | 'white' | 'red' | 'green' | 'yellow';

export interface Fact {
  cloth: Cloth;
  /** What is printed on the flag. The shader knows sky, momo, ketchup and mango; anything else stays plain. */
  print?: 'sky' | 'momo' | 'ketchup' | 'mango';
  label: string;
  text: string;
}

/** Small true things, one to a flag. Add a line to hang another, up to ten. */
export const FACTS: Fact[] = [
  { cloth: 'sky', print: 'sky', label: 'Favourite colour', text: 'Sky blue' },
  { cloth: 'white', print: 'momo', label: 'Favourite food', text: 'C-momo' },
  { cloth: 'red', print: 'ketchup', label: 'Weird fact', text: 'I weirdly like ketchup' },
  { cloth: 'yellow', print: 'mango', label: 'Favourite fruit', text: 'Mango' },
];
