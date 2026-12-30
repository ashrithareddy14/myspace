import type {Metadata} from 'next';import './globals.css';
export const metadata:Metadata={title:'MySpace · Personal Life OS',description:'A private personal command centre.',appleWebApp:{capable:true,title:'MySpace'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
