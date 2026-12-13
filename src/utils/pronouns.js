// Pronouns (Dec 11, Jade). When we talk about someone and have no name for them,
// the sentence uses their pronouns, and the verb has to agree:
// "What kind of help do they need?" but "What kind of help does she need?"
// Each group keeps its words together. Unknown pronouns use they.
//
// Use it with sentences that have {spots}:
//   t('What kind of help {do} {they} need?', pronounVars())
// Spanish sentences in es.js use only {they} / {They} / {them}, since Spanish verbs
// don't change here. Those words are translated too (esa persona, ella, él).
import { t } from './lang'

export const PRONOUNS = {
  they: {
    subject: 'they', object: 'them', possessive: 'their',
    verbs: { do: 'do', are: 'are', have: 'have', need: 'need', were: 'were', live: 'live', keep: 'keep' },
  },
  she: {
    subject: 'she', object: 'her', possessive: 'her',
    verbs: { do: 'does', are: 'is', have: 'has', need: 'needs', were: 'was', live: 'lives', keep: 'keeps' },
  },
  he: {
    subject: 'he', object: 'him', possessive: 'his',
    verbs: { do: 'does', are: 'is', have: 'has', need: 'needs', were: 'was', live: 'lives', keep: 'keeps' },
  },
}

/** The pronoun group for a key ('they', 'she', 'he'). Anything else: they. */
export function pronounSet(key) {
  return PRONOUNS[key] || PRONOUNS.they
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

/** Fill-ins for a sentence: {they} {They} {them} {their} {Their} and the verbs {do} {are} ... */
export function pronounVars(key) {
  const p = pronounSet(key)
  // Subject and object words go through t() so Spanish gets its own words.
  // The possessive and the verbs are English only: Spanish sentences don't use them.
  return {
    they: t(p.subject), They: t(cap(p.subject)),
    them: t(p.object),
    their: p.possessive, Their: cap(p.possessive),
    ...p.verbs,
  }
}
