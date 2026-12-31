'use client';

import {useState,type FormEvent} from 'react';
import {ExternalLink,Pencil,Trash2} from 'lucide-react';
import Sheet from './Sheet';
import useRecords from './useRecords';
import type {AppRecord} from './SectionManager';

const stages=['Wishlist','Applied','Interview','Offer','Rejected'];
const field=(data:FormData,name:string)=>String(data.get(name)??'').trim();
const webLink=(value:string)=>!value?'':/^https?:\/\//i.test(value)?value:`https://${value}`;

export default function Companies({initialRecords,loadError}:{initialRecords:AppRecord[];loadError:string}){
  const {records,error,add,update,remove}=useRecords('companies',initialRecords,loadError);
  const [search,setSearch]=useState('');
  const [editing,setEditing]=useState<AppRecord|null>(null);
  const shown=records.filter(record=>`${record.payload.title} ${record.payload.role??''} ${record.payload.details??''}`.toLowerCase().includes(search.toLowerCase()));

  async function create(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget,data=new FormData(form);
    const title=field(data,'title');
    if(title&&await add({title,role:field(data,'role'),status:field(data,'status')}))form.reset();
  }

  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    void update(editing!,{...editing!.payload,title:field(data,'title'),role:field(data,'role'),status:field(data,'status'),link:webLink(field(data,'link')),details:field(data,'details')});
    setEditing(null);
  }

  return <>
    <header className="section-heading"><h1 className="page-title">Companies</h1><input className="plain-input search-inline" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search companies"/></header>
    {error&&<p className="error section-error">{error}</p>}
    <form className="card quick-bar" onSubmit={create}>
      <input name="title" className="plain-input grow" placeholder="Company name" aria-label="Company name" required/>
      <input name="role" className="plain-input grow" placeholder="Role (optional)" aria-label="Role"/>
      <select name="status" className="plain-input" aria-label="Stage">{stages.map(stage=><option key={stage}>{stage}</option>)}</select>
      <button className="primary">Track company</button>
    </form>
    <div className="board">{stages.map(stage=>{const items=shown.filter(record=>(record.payload.status||stages[0])===stage);return <section key={stage} className={`lane lane-${stage.toLowerCase()}`}>
      <h2>{stage}<span>{items.length}</span></h2>
      {items.map(record=><article className="card company" key={record.id}>
        <h3>{record.payload.title}</h3>
        {record.payload.role&&<p className="muted">{record.payload.role}</p>}
        {record.payload.details&&<p className="muted record-details">{record.payload.details}</p>}
        <select className="plain-input" aria-label={`Stage for ${record.payload.title}`} value={record.payload.status||stages[0]} onChange={event=>update(record,{...record.payload,status:event.target.value})}>{stages.map(option=><option key={option}>{option}</option>)}</select>
        <div className="record-actions">
          {record.payload.link&&<a className="icon-button" href={record.payload.link} target="_blank" rel="noopener noreferrer" aria-label="Open job link"><ExternalLink size={15}/></a>}
          <button className="icon-button" aria-label={`Edit ${record.payload.title}`} onClick={()=>setEditing(record)}><Pencil size={15}/></button>
          <button className="icon-button delete-button" aria-label={`Delete ${record.payload.title}`} onClick={()=>remove(record)}><Trash2 size={15}/></button>
        </div>
      </article>)}
    </section>})}</div>
    {editing&&<Sheet title="Company details" onClose={()=>setEditing(null)}><form className="sheet-form" onSubmit={save}>
      <label>Company<input name="title" className="plain-input" defaultValue={editing.payload.title} required/></label>
      <label>Role<input name="role" className="plain-input" defaultValue={editing.payload.role}/></label>
      <label>Stage<select name="status" className="plain-input" defaultValue={editing.payload.status||stages[0]}>{stages.map(stage=><option key={stage}>{stage}</option>)}</select></label>
      <label>Job or careers link<input name="link" className="plain-input" defaultValue={editing.payload.link}/></label>
      <label>Notes<textarea name="details" className="plain-input" rows={5} defaultValue={editing.payload.details}/></label>
      <button className="primary">Save</button>
    </form></Sheet>}
  </>;
}
