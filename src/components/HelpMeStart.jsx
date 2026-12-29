import { goToBlank, hasUnfilled, starterText } from '../data/starters'
import { getLang, useT } from '../utils/lang'

// A "Help me start" button for an empty box. It adds a few short lines with blanks
// and puts the cursor on the first one. It adds to the box and never erases words.
export default function HelpMeStart({ kind, text, setText, boxRef, show = !text.trim() }) {
  const t = useT()

  function start() {
    const before = text.trimEnd()
    setText((before ? before + '\n' : '') + starterText(kind, getLang()))
    setTimeout(() => goToBlank(boxRef.current), 0)
  }

  return (
    <>
      {show && !hasUnfilled(text) && <button type="button" className="btn btn-outline help-me-start" onClick={start}>{t('Help me start')}</button>}
      <p className="help-me-start-note" role="status">{hasUnfilled(text) ? t("Lines you leave blank won't be sent.") : ''}</p>
    </>
  )
}
