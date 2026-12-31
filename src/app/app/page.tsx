import Link from 'next/link';
import {Award,Bell,BookOpen,BriefcaseBusiness,CalendarDays,CheckSquare,Image,NotebookPen,Repeat,Target} from 'lucide-react';

const tiles=[
  {href:'/app/todo',title:'To-do',Icon:CheckSquare,background:'var(--lavender)',color:'#5b4ee5'},
  {href:'/app/habits',title:'Habits',Icon:Repeat,background:'var(--mint)',color:'#13875a'},
  {href:'/app/prep',title:'Prep',Icon:BookOpen,background:'var(--blue)',color:'#1d6fd1'},
  {href:'/app/companies',title:'Companies',Icon:BriefcaseBusiness,background:'var(--mint)',color:'#13875a'},
  {href:'/app/certifications',title:'Certifications',Icon:Award,background:'var(--cream)',color:'#b7791f'},
  {href:'/app/goals',title:'Goals',Icon:Target,background:'var(--pink)',color:'#cc3d77'},
  {href:'/app/vision-board',title:'Vision Board',Icon:Image,background:'var(--lavender)',color:'#8a3fc0'},
  {href:'/app/calendar',title:'Calendar',Icon:CalendarDays,background:'var(--blue)',color:'#1d6fd1'},
  {href:'/app/reminders',title:'Reminders',Icon:Bell,background:'var(--cream)',color:'#b7791f'},
  {href:'/app/notes',title:'Notes',Icon:NotebookPen,background:'var(--mint)',color:'#13875a'},
];

// Rendered per request so the date never freezes at build time.
export const dynamic='force-dynamic';

export default function Dashboard(){
  const today=new Intl.DateTimeFormat('en',{weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date());
  return <main className="main">
    <header className="hero"><p>{today}</p><h1>Good to see you.</h1></header>
    <div className="tiles">{tiles.map(({href,title,Icon,background,color})=><Link key={href} href={href} className="tile"><span className="tile-icon" style={{background,color}}><Icon size={22}/></span><h2>{title}</h2></Link>)}</div>
    <p className="muted dashboard-foot"><a className="link" href="/api/export">Export your data</a></p>
  </main>;
}
