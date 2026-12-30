import {notFound} from 'next/navigation';
import {createClient} from '@/lib/supabase/server';
import SectionManager,{type AppRecord} from '../components/SectionManager';

const sections={
  prep:{title:'Prep'},
  companies:{title:'Companies'},
  certifications:{title:'Certifications'},
  todo:{title:'To-do'},
  goals:{title:'Goals'},
  'vision-board':{title:'Vision Board'},
  calendar:{title:'Calendar'},
  reminders:{title:'Reminders'},
  notes:{title:'Notes'},
  'password-vault':{title:'Password Vault'},
} as const;

export default async function SectionPage({params}:{params:Promise<{section:string}>}){
  const {section}=await params;
  if(!(section in sections))notFound();
  const key=section as keyof typeof sections;
  const info=sections[key];
  if(key==='password-vault')return <main className="main"><h1 className="page-title">{info.title}</h1><section className="card vault-card"><h2>Keep credentials in your password manager</h2><p className="muted">MySpace does not save website passwords or recovery codes. Open your password manager to view or add credentials.</p></section></main>;
  const supabase=await createClient();
  const {data,error}=await supabase.from('app_records').select('id,record_type,payload,created_at,updated_at').eq('record_type',key).order('updated_at',{ascending:false});
  return <main className="main"><SectionManager section={key} title={info.title} initialRecords={(data??[]) as AppRecord[]} loadError={error?'Could not load this section. Check the Supabase connection and apply the password-only policy migration.':''}/></main>;
}
