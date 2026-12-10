export const SITE = {
  name: 'TechByss',
  shortName: 'TB',
  url: 'https://techbyss.pages.dev',
  tagline: 'टेक्नोलॉजी को आसान हिंदी में समझें',
  language: 'hi-IN',
  author: 'TechByss Editorial Desk',
  contactEmail: '', // अपना ईमेल हो तो यहां डालें; खाली होने पर ईमेल लिंक नहीं दिखेगा।
  description:
    'मोबाइल, कंप्यूटर, AI, साइबर सुरक्षा, गैजेट्स और डिजिटल सेवाओं की उपयोगी जानकारी सरल हिंदी में।',
  nav: [
    { label: 'होम', href: '/' },
    { label: 'मोबाइल ऐप्स', href: '/mobile-apps/' },
    { label: 'मोबाइल टिप्स', href: '/mobile-tips/' },
    { label: 'PC टिप्स', href: '/pc-tips/' },
    { label: 'AI', href: '/ai-technology/' },
    { label: 'साइबर सुरक्षा', href: '/cyber-security/' },
  ],
  footerLinks: [
    { label: 'हमारे बारे में', href: '/about/' },
    { label: 'संपर्क', href: '/contact/' },
    { label: 'संपादकीय नीति', href: '/editorial-policy/' },
    { label: 'तथ्य-जाँच नीति', href: '/fact-checking-policy/' },
    { label: 'गोपनीयता नीति', href: '/privacy-policy/' },
    { label: 'अस्वीकरण', href: '/disclaimer/' },
    { label: 'नियम और शर्तें', href: '/terms/' },
    { label: 'साइटमैप', href: '/sitemap/' },
  ],
} as const;
