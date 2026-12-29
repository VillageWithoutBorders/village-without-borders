// Starter words for a village charter (Dec 28, Jade: "make it an easier template
// to follow"). These go into the box as the leader's own words and get saved, so
// they don't go through t(): a skin name or a plain-words note like "(a team chat)"
// must never end up inside a village's charter.
// ____ is a blank to fill in. The page won't save while one is left.
export const BLANK = /_{3,}/

export const CHARTER_STARTER = {
  en: {
    story: `Our village is called ____ because ____.
Around here you'll find ____.
People here are known for ____.
You belong here if ____.`,
    cares: `We want every neighbor to have ____.
Together we want to:
- Share ____
- Check on ____
- Get ready for ____
- Get together for ____`,
    rules: [
      'Everyone is welcome. Treat people with kindness.',
      'Ask for help without shame. You don\'t have to explain why.',
      'Offer only what you can really do. It\'s okay to say no.',
      'If you say yes and can\'t make it, tell the person as soon as you can.',
      'Help is free. No selling, and no paying back.',
      'What a neighbor shares with you stays with you. Ask before you repeat it.',
      'Meet in a public place the first time. Bring someone if you like.',
      'Disagree with the idea, not the person. Take a break if it gets heated.',
      'No campaigning in the village chat.',
      'In danger? Call 911 first, then tell your neighbors.',
    ],
  },
  es: {
    story: `Nuestra aldea se llama ____ porque ____.
Por aquí va a encontrar ____.
A la gente de aquí se le conoce por ____.
Este es su lugar si ____.`,
    cares: `Queremos que cada vecino tenga ____.
Juntos queremos:
- Compartir ____
- Estar al pendiente de ____
- Prepararnos para ____
- Reunirnos para ____`,
    rules: [
      'Todos son bienvenidos. Trate a la gente con amabilidad.',
      'Pida ayuda sin pena. No tiene que explicar por qué.',
      'Ofrezca solo lo que de verdad puede hacer. Está bien decir que no.',
      'Si dice que sí y no puede ir, avise a la persona lo antes posible.',
      'La ayuda es gratis. No se vende nada y no hay que devolver el favor.',
      'Lo que un vecino le cuenta se queda con usted. Pregunte antes de repetirlo.',
      'La primera vez, reúnanse en un lugar público. Lleve a alguien si quiere.',
      'Critique la idea, no a la persona. Tome un descanso si se calientan los ánimos.',
      'No se hace campaña política en el chat de la aldea.',
      '¿Está en peligro? Llame primero al 911 y luego avise a sus vecinos.',
    ],
  },
}

// "1. Be kind." and "- Be kind." both count as the rule "Be kind."
const bare = (line) => line.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '').trim()

export function hasRule(text, rule) {
  return text.split('\n').some((l) => bare(l) === rule)
}

// Adds the rule on its own line, or takes that line out if it's already there.
export function toggleRule(text, rule) {
  if (hasRule(text, rule)) return text.split('\n').filter((l) => bare(l) !== rule).join('\n')
  const start = text.trimEnd()
  return start ? start + '\n' + rule : rule
}
