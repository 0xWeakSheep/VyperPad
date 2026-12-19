import { createContext, useContext, useEffect, useState } from 'react'
import { IconWorld } from '@tabler/icons-react'

const Language = createContext(null)
const english = (en) => en
const chinese = (_, zh) => zh

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() =>
    localStorage.getItem('uiLanguage') === 'zh' ? 'zh' : 'en',
  )
  const t = lang === 'zh' ? chinese : english
  useEffect(() => {
    document.documentElement.lang = t('en', 'zh-CN')
  }, [t])
  function toggleLanguage() {
    const next = t('zh', 'en')
    localStorage.setItem('uiLanguage', next)
    setLang(next)
  }
  return <Language.Provider value={{ lang, t, toggleLanguage }}>{children}</Language.Provider>
}

export const useLanguage = () => useContext(Language)

export function LanguageSwitch() {
  const { t, toggleLanguage } = useLanguage()
  return (
    <button
      type="button"
      className="language"
      onClick={toggleLanguage}
      title={t('Switch to Chinese', '切换至英文')}
      aria-label={t('Switch to Chinese · 中文', '切换至英文 · English')}
    >
      <IconWorld aria-hidden="true" size={17} stroke={1.65} />
      <span lang={t('zh-CN', 'en')}>{t('中文', 'EN')}</span>
    </button>
  )
}
