'use client';

import type {ReactNode} from 'react';
import {X} from 'lucide-react';

type Props={title:string;className?:string;onClose:()=>void;children:ReactNode};

// A centred pop-up used to open and edit a single card.
export default function Sheet({title,className='',onClose,children}:Props){
  return <dialog ref={element=>{if(element&&!element.open)element.showModal()}} className={`note-dialog sheet ${className}`} aria-label={title} onClose={onClose}>
    <div className="note-body">
      <header><h2>{title}</h2><button type="button" className="icon-button" aria-label="Close" onClick={onClose}><X size={20}/></button></header>
      {children}
    </div>
  </dialog>;
}
