'use client';

import {useState,type ChangeEvent,type FormEvent,type ReactNode} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';
import {Award,BookOpen,Check,ExternalLink,FileText,Link2,Upload,X} from 'lucide-react';
import type {AppRecord} from './SectionManager';

export const bucket='myspace-private';
// Only types that are safe to open in the browser.
const allowed=['application/pdf','image/png','image/jpeg','image/webp'];

type Props={record:AppRecord;supabase:SupabaseClient;onToggle:()=>void;onSave:(payload:AppRecord['payload'])=>Promise<boolean>;actions:ReactNode};

export default function Certificate({record,supabase,onToggle,onSave,actions}:Props){
  const {title,details,done,link,file_path:path,file_name:fileName}=record.payload;
  const courseUrl=details&&/^https?:\/\/\S+$/i.test(details.trim())?details.trim():'';
  const [linkValue,setLinkValue]=useState('');
  const [linking,setLinking]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');

  async function addLink(event:FormEvent){
    event.preventDefault();
    const value=linkValue.trim();
    const url=/^https?:\/\//i.test(value)?value:`https://${value}`;
    if(!value||!URL.canParse(url)){setError('Enter a valid web link.');return}
    setError('');setBusy(true);
    if(await onSave({...record.payload,link:url,done:true})){setLinkValue('');setLinking(false)}
    setBusy(false);
  }

  async function upload(event:ChangeEvent<HTMLInputElement>){
    const input=event.currentTarget;
    const file=input.files?.[0];
    input.value='';
    if(!file)return;
    if(!allowed.includes(file.type)){setError('Upload a PDF, PNG, JPG or WEBP file.');return}
    if(file.size>20*1024*1024){setError('File must be under 20 MB.');return}
    setError('');setBusy(true);
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session)throw new Error('Please sign in again.');
      const safeName=file.name.replace(/[^\w.-]+/g,'_');
      const target=`${session.user.id}/certifications/${record.id}/${crypto.randomUUID()}-${safeName}`;
      const {error:uploadError}=await supabase.storage.from(bucket).upload(target,file,{contentType:file.type,upsert:false});
      if(uploadError)throw new Error(uploadError.message);
      if(!await onSave({...record.payload,file_path:target,file_name:file.name,done:true}))await supabase.storage.from(bucket).remove([target]);
      else if(path)await supabase.storage.from(bucket).remove([path]);
    }catch(caught){setError(caught instanceof Error?caught.message:'Could not upload this certificate or badge.');}
    finally{setBusy(false);}
  }

  // Downloads through the signed-in session, so no shareable link to the file is ever created.
  async function view(){
    const tab=window.open('','_blank');
    const {data,error:readError}=await supabase.storage.from(bucket).download(path!);
    if(readError||!tab){tab?.close();setError(readError?.message??'Allow pop-ups to view the file.');return}
    tab.location.href=URL.createObjectURL(data);
  }

  async function removeFile(){
    if(!window.confirm(`Remove “${fileName}”?`))return;
    const {file_path,file_name,...rest}=record.payload;
    if(await onSave(rest))await supabase.storage.from(bucket).remove([path!]);
  }

  function removeLink(){
    const {link:removed,...rest}=record.payload;
    void onSave(rest);
  }

  return <article className={`card cert${done?' cert-complete':''}`}>
    <header>
      <span className="cert-medal"><Award size={22}/></span>
      <div className="cert-title"><h2>{title||'Untitled certification'}</h2>
        <button type="button" className="cert-status" aria-pressed={Boolean(done)} onClick={onToggle}>{done?<><Check size={13}/> Completed</>:'Mark as done'}</button>
      </div>
      {actions}
    </header>
    {courseUrl?<a className="cert-course" href={courseUrl} target="_blank" rel="noopener noreferrer"><BookOpen size={14}/> Course page</a>:details&&<p className="muted cert-note">{details}</p>}
    {(link||path)&&<div className="cert-proofs">
      {path&&<span className="cert-chip"><button type="button" onClick={view} title={fileName}><FileText size={15}/><span>{fileName}</span></button><button type="button" aria-label="Remove file" onClick={removeFile}><X size={14}/></button></span>}
      {link&&<span className="cert-chip"><a href={link} target="_blank" rel="noopener noreferrer" title={link}><ExternalLink size={15}/><span>Credential link</span></a><button type="button" aria-label="Remove link" onClick={removeLink}><X size={14}/></button></span>}
    </div>}
    {linking?<form className="cert-link-form" onSubmit={addLink}><input autoFocus aria-label="Certificate or badge link" value={linkValue} onChange={event=>setLinkValue(event.target.value)} placeholder="Paste certificate or badge link"/><button className="secondary-button" disabled={busy||!linkValue.trim()}>Save</button><button type="button" className="icon-button" aria-label="Cancel" onClick={()=>setLinking(false)}><X size={15}/></button></form>
    :<footer>
      <label className="cert-action"><Upload size={15}/> {busy?'Uploading…':path?'Replace file':'Upload certificate'}<input type="file" accept={allowed.join(',')} onChange={upload} disabled={busy}/></label>
      <button type="button" className="cert-action" onClick={()=>setLinking(true)}><Link2 size={15}/> {link?'Change link':'Add link'}</button>
    </footer>}
    {error&&<p className="error">{error}</p>}
  </article>;
}
