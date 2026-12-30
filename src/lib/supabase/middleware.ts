import {createServerClient,type SetAllCookies} from '@supabase/ssr';
import {NextResponse,type NextRequest} from 'next/server';

export async function updateSession(request:NextRequest){
  let response=NextResponse.next({request});
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url||!key)return response;
  const setAll: SetAllCookies = values => {
    values.forEach(({name,value})=>request.cookies.set(name,value));
    response=NextResponse.next({request});
    values.forEach(({name,value,options})=>response.cookies.set(name,value,options));
  };
  // Redirects must carry over any cookies Supabase refreshed or cleared.
  const toLogin=(message?:string)=>{const target=request.nextUrl.clone();target.pathname='/login';target.search=message?`?error=${encodeURIComponent(message)}`:'';const redirect=NextResponse.redirect(target);response.cookies.getAll().forEach(cookie=>redirect.cookies.set(cookie));return redirect;};
  const supabase=createServerClient(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll}});
  const {data:claimsData,error:claimsError}=await supabase.auth.getClaims();
  const claims=claimsData?.claims;
  const protectedRoute=/^\/app(\/|$)/.test(request.nextUrl.pathname);
  if(protectedRoute&&(claimsError||!claims?.sub))return toLogin();
  if(protectedRoute&&claims?.sub){
    const {data:allowed,error}=await supabase.rpc('is_authorized_myspace_user');
    if(error)return toLogin('Could not verify access. Please try again.');
    if(!allowed){await supabase.auth.signOut();return toLogin('This account is not authorized.');}
  }
  return response;
}
