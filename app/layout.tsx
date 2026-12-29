import type { Metadata, Viewport } from 'next';
import { Anek_Latin } from 'next/font/google';
import './globals.css';
import { links } from './content';

const anek = Anek_Latin({ subsets: ['latin'], axes: ['wdth'], variable: '--anek', display: 'swap' });
const site = 'https://hemant-portfolio-iota.vercel.app', about = 'Hemant Kumar studies computer science and AI, researches trading signals on WorldQuant BRAIN, and builds things you can take apart. Drive through the portfolio.';
export const metadata: Metadata = { metadataBase: new URL(site), title: 'Hemant Kumar: computer science, AI and quant research', description: about, alternates: { canonical: '/' }, openGraph: { title: 'Hemant Kumar', description: about, url: site, type: 'website', images: ['/img/og.jpg'] }, twitter: { card: 'summary_large_image' } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#f6cfae' };
const person = { '@context': 'https://schema.org', '@type': 'Person', name: 'Hemant Kumar', url: site, address: { '@type': 'PostalAddress', addressLocality: 'Delhi', addressCountry: 'IN' }, affiliation: { '@type': 'CollegeOrUniversity', name: 'Newton School of Technology, Rishihood University' }, sameAs: [links.github, links.linkedin] };
const theme = `{let t;try{t=localStorage.getItem('hk-theme')}catch{}document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme:dark)').matches?'night':'day');if(!matchMedia('(prefers-reduced-motion:reduce)').matches)document.documentElement.dataset.motion='on'}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={anek.variable} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: theme }} /><noscript><style>{'.loader{display:none!important}.line i,.wd i,.w,.panel,.panel *,.honours *,.contact *{transform:none!important;opacity:1!important;clip-path:none!important}'}</style></noscript></head><body>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} /></body></html>;
}
