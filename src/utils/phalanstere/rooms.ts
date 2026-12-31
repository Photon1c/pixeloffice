export const ROOM_TYPES: Record<string, { label: string; plural: string; social?: number; level?: number }> = {
  studio:       { label: 'Studio',         plural: 'Studios',         social: 0, level: 0 },
  kitchen:      { label: 'Kitchen',        plural: 'Kitchens',        social: 1, level: 0 },
  dining:       { label: 'Dining hall',    plural: 'Dining halls',    social: 1, level: 0 },
  breakroom:    { label: 'Break room',     plural: 'Break rooms',     social: 1.4, level: 1 },
  library:      { label: 'Library',        plural: 'Libraries',       social: 1.1, level: 1 },
  meeting:      { label: 'Meeting room',   plural: 'Meeting rooms',   social: 1.2, level: 1 },
  workshop:     { label: 'Workshop',       plural: 'Workshops',       social: 1, level: 0 },
  servers:      { label: 'Server room',    plural: 'Server rooms',    social: .35, level: 0 },
  utility:      { label: 'Utility closet', plural: 'Utility closets', social: .3, level: 0 },
  music:        { label: 'Music room',     plural: 'Music rooms',     social: .8, level: 2 },
  conservatory: { label: 'Conservatory',   plural: 'Conservatories',  social: 1, level: 2 },
  stairs:       { label: 'Stairs',         plural: 'Stairs',          social: .1, level: 0 },
};

export const COMMUNAL = Object.keys(ROOM_TYPES).filter(k => k !== 'studio' && k !== 'stairs');
