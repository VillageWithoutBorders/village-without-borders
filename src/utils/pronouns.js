// Pronouns for sentences about a person (Dec 11).
// The app does not store anyone's pronouns yet, so every sentence about a person
// without a name uses "they". Anything unknown also counts as "they".
// A pronoun picker is a separate feature; this file is ready for it.
//
// Words on screen still go through t() as whole sentences, so Spanish can be
// translated properly. Use this file to choose which whole sentence to show.

export const PRONOUNS = {
  they: { subject: 'they', object: 'them', possessive: 'their' },
  she: { subject: 'she', object: 'her', possessive: 'her' },
  he: { subject: 'he', object: 'him', possessive: 'his' },
}

// Verb pairs: the form for "they" and the form for "she" and "he".
export const VERBS = {
  do: { they: 'do', one: 'does' },
  is: { they: 'are', one: 'is' },
  has: { they: 'have', one: 'has' },
  need: { they: 'need', one: 'needs' },
}

// The pronoun key to use. Unknown or empty = 'they'.
export function pronounKey(value) {
  const k = String(value || '').trim().toLowerCase()
  return PRONOUNS[k] ? k : 'they'
}

// The pronoun set to use: { subject, object, possessive }.
export function pronounsFor(value) {
  return PRONOUNS[pronounKey(value)]
}

// The verb that goes with those pronouns: verbFor('need', 'they') = 'need', verbFor('need', 'she') = 'needs'.
export function verbFor(verb, value) {
  const pair = VERBS[verb]
  if (!pair) return verb
  return pronounKey(value) === 'they' ? pair.they : pair.one
}

// Pick a whole sentence by pronoun: { they: '...', she: '...', he: '...' }.
// Falls back to the "they" sentence when there isn't one for that pronoun.
export function bySentence(sentences, value) {
  return sentences[pronounKey(value)] || sentences.they
}
