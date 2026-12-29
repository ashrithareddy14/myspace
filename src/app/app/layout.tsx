import Link from 'next/link';
import TopNav from './components/TopNav';

export default function AppLayout({children}:{children:React.ReactNode}){
  return <div className="app-frame"><header className="app-header"><div className="app-header-top"><Link className="brand brand-link" href="/app">myspace<span className="brand-dot">.</span></Link><form action="/logout" method="post"><button className="logout">Log out</button></form></div><TopNav/></header>{children}</div>;
}
