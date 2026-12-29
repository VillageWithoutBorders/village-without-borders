// Starter lines for boxes that are hard to begin (Dec 29, Jade). ____ is a spot to fill in.
// These become the person's own words and get saved or sent, so they don't go through
// t(): a skin name or a plain-words note must never end up inside someone's message.
//
// A line nobody touched is left out when the words are sent, so a blank never
// stops anyone from asking for help. One blank per line keeps that simple.
export const BLANK = '____'

const STARTERS = {
  en: {
    ask: ['I need help with ____.', 'What would help most: ____.', 'Good to know: ____.'],
    askOther: ['Help is needed with ____.', 'What would help most: ____.', 'Good to know: ____.'],
    hello: ['I like ____.', 'I can help with ____.', 'I could use a hand with ____.'],
    ambassador: ["I've been part of this community for ____.", 'You may know me from ____.', 'This person or group can vouch for me: ____.'],
  },
  es: {
    ask: ['Necesito ayuda con ____.', 'Lo que más ayudaría: ____.', 'Es bueno saber: ____.'],
    askOther: ['Se necesita ayuda con ____.', 'Lo que más ayudaría: ____.', 'Es bueno saber: ____.'],
    hello: ['Me gusta ____.', 'Puedo ayudar con ____.', 'Me vendría bien ayuda con ____.'],
    ambassador: ['He sido parte de esta comunidad por ____.', 'Tal vez me conozcan de ____.', 'Esta persona o grupo puede responder por mí: ____.'],
  },
}

const ALL_LINES = new Set(Object.values(STARTERS).flatMap((s) => Object.values(s).flat()))
const untouched = (line) => ALL_LINES.has(line.trim())

export function starterText(kind, lang) {
  return (STARTERS[lang] || STARTERS.en)[kind].join('\n')
}

export function hasUnfilled(text) {
  return text.split('\n').some(untouched)
}

// The person's words without the starter lines they skipped.
export function dropUnfilled(text) {
  if (!hasUnfilled(text)) return text
  return text.split('\n').filter((l) => !untouched(l)).join('\n')
}

// Selects the first blank, so typing fills it in.
export function goToBlank(box) {
  if (!box) return
  box.focus()
  let at = 0
  for (const line of box.value.split('\n')) {
    if (untouched(line)) {
      const start = at + line.indexOf(BLANK)
      box.setSelectionRange(start, start + BLANK.length)
      return
    }
    at += line.length + 1
  }
}
