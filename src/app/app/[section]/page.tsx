import {notFound,redirect} from 'next/navigation';
import {createClient} from '@/lib/supabase/server';
import SectionManager,{type AppRecord} from '../components/SectionManager';

const sections={
  prep:{title:'Prep',description:'Keep interview preparation topics, resources, and study notes together.'},
  companies:{title:'Companies',description:'Track companies, roles, applications, and interview notes.'},
  certifications:{title:'Certifications',description:'Keep certification plans and progress in one place.'},
  todo:{title:'To-do',description:'Add tasks to specific dates and switch between days to see what is due.'},
  goals:{title:'Goals',description:'Write down goals and the steps you want to take.'},
  'vision-board':{title:'Vision Board',description:'Save ideas and captions for the things you want to work toward.'},
  calendar:{title:'Calendar',description:'Keep important dates and event notes together.'},
  reminders:{title:'Reminders',description:'Save reminders so you can find them again.'},
  notes:{title:'Notes',description:'Create, edit, and search personal notes.'},
  'password-vault':{title:'Password Vault',description:'Website passwords are not stored in MySpace. Use an established password manager for credentials.'},
} as const;

export default async function SectionPage({params}:{params:Promise<{section:string}>}){
  const {section}=await params;
  if(!(section in sections))notFound();
  const key=section as keyof typeof sections;
  const info=sections[key];
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect('/login');
  if(key==='password-vault')return <main className="main"><h1 className="page-title">{info.title}</h1><section className="card vault-card"><h2>Keep credentials in your password manager</h2><p className="muted">MySpace does not save website passwords or recovery codes. Open your password manager to view or add credentials.</p></section></main>;
  const {data,error}=await supabase.from('app_records').select('id,record_type,payload,created_at,updated_at').eq('record_type',key).order('updated_at',{ascending:false});
  return <main className="main"><SectionManager section={key} title={info.title} description={info.description} initialRecords={(data??[]) as AppRecord[]} loadError={error?'Could not load this section. Check the Supabase connection and apply the password-only policy migration.':''}/></main>;
}
