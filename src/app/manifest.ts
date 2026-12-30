import type {MetadataRoute} from 'next';

export default function manifest():MetadataRoute.Manifest{
  return {
    name:'MySpace',
    short_name:'MySpace',
    description:'A private personal command centre.',
    start_url:'/app',
    display:'standalone',
    background_color:'#faf5f4',
    theme_color:'#ffffff',
    icons:[
      {src:'/icons/icon-192.png',sizes:'192x192',type:'image/png'},
      {src:'/icons/icon-512.png',sizes:'512x512',type:'image/png'},
      {src:'/icons/maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
    ],
  };
}