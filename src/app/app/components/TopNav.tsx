'use client';

import Link,{useLinkStatus} from 'next/link';
import {usePathname} from 'next/navigation';
import {Home,BookOpen,BriefcaseBusiness,Award,CheckSquare,Target,Image,CalendarDays,Bell,NotebookPen,Shield,Repeat} from 'lucide-react';

const links=[
  {label:'Dashboard',href:'/app',icon:Home},
  {label:'Prep',href:'/app/prep',icon:BookOpen},
  {label:'Companies',href:'/app/companies',icon:BriefcaseBusiness},
  {label:'Certifications',href:'/app/certifications',icon:Award},
  {label:'To-do',href:'/app/todo',icon:CheckSquare},
  {label:'Habits',href:'/app/habits',icon:Repeat},
  {label:'Goals',href:'/app/goals',icon:Target},
  {label:'Vision Board',href:'/app/vision-board',icon:Image},
  {label:'Calendar',href:'/app/calendar',icon:CalendarDays},
  {label:'Reminders',href:'/app/reminders',icon:Bell},
  {label:'Notes',href:'/app/notes',icon:NotebookPen},
  {label:'Password Vault',href:'/app/password-vault',icon:Shield},
];

// Marks the clicked link at once, while the next page is still loading.
function NavLabel({label,Icon}:{label:string;Icon:typeof Home}){
  const {pending}=useLinkStatus();
  return <span className={`top-nav-label${pending?' pending':''}`}><Icon size={16}/><span>{label}</span></span>;
}

export default function TopNav(){
  const pathname=usePathname();

  return <nav className="top-nav" aria-label="Main navigation">{links.map(({label,href,icon:Icon})=>{
    const active=href==='/app'?pathname==='/app':pathname.startsWith(href);
    return <Link key={href} href={href} className={`top-nav-link${active?' active':''}`} aria-current={active?'page':undefined}><NavLabel label={label} Icon={Icon}/></Link>;
  })}</nav>;
}
