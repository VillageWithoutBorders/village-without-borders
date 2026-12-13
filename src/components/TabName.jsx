import { useT, tabWord } from '../utils/lang'
import { useSkin } from '../utils/skin'

// The words on a top bar tab: "My World". With a skin on (Nov 11), the skin's name
// ("My Galaxy") and the plain name on a small second line ("(My World)"), so people always
// know which place it is. Screen readers hear the tab's aria-label instead.
// Dec 11 (Jade's phone at Largest): the plain line sits inside the label and is sized
// from it (0.8em), so it is always smaller than the skin's name, at every text size.
export default function TabName({ word }) {
  const t = useT()
  const skin = useSkin()
  if (skin === 'home') {
    return <span className="header-btn-label" aria-hidden="true"><span className="header-my">{t('My ')}</span>{tabWord(word)}</span>
  }
  return (
    <span className="header-btn-label header-name" aria-hidden="true">
      <span className="header-skin"><span className="header-my">{t('My ')}</span>{tabWord(word)}</span>
      {/* t('My ') and t(word) apart, so the skin doesn't turn "My Corner" into "My Bunk" here. */}
      <span className="header-plain">({t('My ').trim()} {t(word)})</span>
    </span>
  )
}
