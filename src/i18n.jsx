// English + Hindi UI strings. Career role data remains static JSON.
import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const dict = {
  en: {
    'nav.home': 'Home',
    'nav.chat': 'Career guide',
    'nav.match': 'Profile Match',
    'nav.hackathons': 'Hackathons',
    'nav.projects': 'Projects',
    'nav.profile': 'Profile',
    'nav.resume': 'Resume',
    'nav.community': 'Community',
    'nav.admin': 'Admin',
    'nav.login': 'Sign in',
    'nav.logout': 'Sign out',
    'nav.language': 'Language',
    'common.next': 'Next',
    'common.back': 'Back',
    'common.skip': 'Skip',
    'common.start': 'Start Tour',
    'common.close': 'Close',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.edit': 'Edit',
    'common.loading': 'Loading…',
    'common.retry': 'Retry',
    'common.goTo': 'Go to page →',
    'hero.tagline': 'Explore careers. Close skill gaps. Get job-ready.',
    'hero.sub': 'Role guides, 15 portfolio project briefs, hackathon links in Telegram, a one-click resume and a career assistant that never guesses live.',
    'hero.cta': 'Build my career plan',
    'hero.cta2': 'Check my profile match',
    'onb.1.title': 'Welcome to Lakshya AI',
    'onb.1.body': 'Your career co-pilot: explore roles, choose skills to work on, and build a portfolio that supports your next step.',
    'onb.2.title': 'Career guidance you can inspect',
    'onb.2.body': 'Explore role guides and see archived job-posting sources when they are available. Guides without sources are clearly marked, not presented as verified counts.',
    'onb.3.title': 'Projects & hackathons',
    'onb.3.body': 'Build from 15 portfolio project briefs, find current hackathon links in the Lakshya AI Telegram group, and request a human project review.',
    'onb.4.title': 'Your platform guide',
    'onb.4.body': 'Career guide for role plans, Profile for your story, Projects to build proof, Resume Builder to apply, and Community to share portfolios.',
    'login.title': 'Sign in to Lakshya AI',
    'login.google': 'Continue with Google',
    'login.email': 'Email',
    'login.password': 'Password',
    'login.name': 'Full name',
    'login.signin': 'Sign in',
    'login.signup': 'Create account',
    'login.switchToSignup': 'New here? Create an account',
    'login.switchToSignin': 'Already have an account? Sign in',
    'login.authUnavailable': 'Account services are not configured',
    'login.authUnavailableSub': 'Lakshya AI sign-in requires the site administrator to configure Firebase Authentication. No temporary or sample accounts are available.',
    'footer.privacy': 'Privacy Policy',
    'footer.feedback': 'Feedback',
    'footer.rights': 'Built for learners, by learners.',
    'profile.completion': 'Profile completion',
    'profile.public': 'Public profile',
    'profile.private': 'Private profile',
    'trust.basedOn': 'Based on',
    'trust.postings': 'job postings',
    'trust.updated': 'updated',
    'resume.download': 'Download PDF',
    'resume.gap': 'Skill-gap box',
    'resume.vsRole': 'Resume vs role match',
  },
  hi: {
    'nav.home': 'होम',
    'nav.chat': 'करियर गाइड',
    'nav.match': 'प्रोफ़ाइल मैच',
    'nav.hackathons': 'हैकाथॉन',
    'nav.projects': 'प्रोजेक्ट्स',
    'nav.profile': 'प्रोफ़ाइल',
    'nav.resume': 'रिज़्यूमे',
    'nav.community': 'कम्युनिटी',
    'nav.admin': 'एडमिन',
    'nav.login': 'साइन इन',
    'nav.logout': 'साइन आउट',
    'nav.language': 'भाषा',
    'common.next': 'आगे',
    'common.back': 'पीछे',
    'common.skip': 'छोड़ें',
    'common.start': 'टूर शुरू करें',
    'common.close': 'बंद करें',
    'common.save': 'सेव करें',
    'common.cancel': 'रद्द करें',
    'common.edit': 'बदलें',
    'common.loading': 'लोड हो रहा है…',
    'common.retry': 'फिर कोशिश करें',
    'common.goTo': 'पेज पर जाएँ →',
    'hero.tagline': 'करियर खोजें। स्किल गैप पाटें। जॉब-रेडी बनें।',
    'hero.sub': 'रोल गाइड, 15 पोर्टफोलियो प्रोजेक्ट, Telegram पर हैकाथॉन लिंक, एक-क्लिक रिज़्यूमे और करियर असिस्टेंट जो लाइव अंदाज़ा नहीं लगाता।',
    'hero.cta': 'अपना करियर प्लान बनाएँ',
    'hero.cta2': 'अपना प्रोफ़ाइल मैच देखें',
    'onb.1.title': 'Lakshya AI में आपका स्वागत है',
    'onb.1.body': 'आपका करियर को-पायलट: रोल खोजें, सीखने के लिए स्किल चुनें और अपने अगले कदम के लिए पोर्टफोलियो बनाएँ।',
    'onb.2.title': 'जाँचने योग्य करियर गाइडेंस',
    'onb.2.body': 'रोल गाइड देखें और जहाँ उपलब्ध हों वहाँ जॉब-पोस्टिंग स्रोत भी देखें। बिना स्रोत वाले गाइड को साफ़ तौर पर चिह्नित किया जाता है।',
    'onb.3.title': 'प्रोजेक्ट्स और हैकाथॉन',
    'onb.3.body': '15 पोर्टफोलियो प्रोजेक्ट में से बनाएँ, Lakshya AI Telegram ग्रुप में ताज़ा हैकाथॉन लिंक पाएँ और प्रोजेक्ट की मानवीय समीक्षा माँगें।',
    'onb.4.title': 'आपका प्लेटफ़ॉर्म गाइड',
    'onb.4.body': 'रोल प्लान के लिए करियर गाइड, आपकी कहानी के लिए प्रोफ़ाइल, प्रमाण के लिए प्रोजेक्ट, अप्लाई करने के लिए रिज़्यूमे बिल्डर और पोर्टफोलियो साझा करने के लिए कम्युनिटी।',
    'login.title': 'Lakshya AI में साइन इन करें',
    'login.google': 'Google से जारी रखें',
    'login.email': 'ईमेल',
    'login.password': 'पासवर्ड',
    'login.name': 'पूरा नाम',
    'login.signin': 'साइन इन',
    'login.signup': 'खाता बनाएँ',
    'login.switchToSignup': 'नए हैं? खाता बनाएँ',
    'login.switchToSignin': 'पहले से खाता है? साइन इन करें',
    'login.authUnavailable': 'खाता सेवाएँ कॉन्फ़िगर नहीं हैं',
    'login.authUnavailableSub': 'Lakshya AI साइन-इन के लिए साइट एडमिन को Firebase Authentication कॉन्फ़िगर करना होगा। कोई अस्थायी या नमूना खाता उपलब्ध नहीं है।',
    'footer.privacy': 'प्राइवेसी पॉलिसी',
    'footer.feedback': 'फ़ीडबैक',
    'footer.rights': 'सीखने वालों के लिए, सीखने वालों द्वारा।',
    'profile.completion': 'प्रोफ़ाइल पूर्णता',
    'profile.public': 'पब्लिक प्रोफ़ाइल',
    'profile.private': 'प्राइवेट प्रोफ़ाइल',
    'trust.basedOn': 'आधार',
    'trust.postings': 'जॉब-पोस्टिंग',
    'trust.updated': 'अपडेट',
    'resume.download': 'PDF डाउनलोड करें',
    'resume.gap': 'स्किल-गैप बॉक्स',
    'resume.vsRole': 'रिज़्यूमे बनाम रोल मैच',
  },
}

const LangContext = createContext(null)

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('cc_lang') || 'en')
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  const value = useMemo(() => {
    const t = (key) => dict[lang]?.[key] ?? dict.en[key] ?? key
    const set = (nextLanguage) => {
      setLang(nextLanguage)
      localStorage.setItem('cc_lang', nextLanguage)
      document.documentElement.lang = nextLanguage
    }
    return { lang, setLang: set, t }
  }, [lang])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export function useLang() {
  return useContext(LangContext)
}
