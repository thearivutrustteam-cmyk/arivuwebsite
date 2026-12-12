import {url,key,enabled} from './arivu-id-config.js';
const $=id=>document.getElementById(id), show=(id,yes)=>{$(id).hidden=!yes}, status=s=>{$('status').textContent=s};
let client,user,member,recovering=false,busy=false;
const redirect=location.origin+location.pathname;
const checked=r=>{if(r.error)throw r.error;return r.data};
const run=fn=>async e=>{e?.preventDefault();if(busy)return;busy=true;try{await fn()}catch(err){status(err.message||'Request failed. Try again.')}finally{busy=false}};
function clear(){for(const id of ['auth','member','work','staff','recovery'])show(id,false);$('notes').value='';$('files').replaceChildren();$('pair-code').textContent='';$('password').value='';$('new-password').value='';$('file').value='';$('staff-code').value='';$('member-id').textContent='';$('member-state').textContent='';user=null;member=null;}
async function refresh(){
 clear();
 if(recovering){show('recovery',true);return}
 const session=checked(await client.auth.getSession()).session;
 if(!session){show('auth',true);status('Sign in or create an account.');return}
 user=checked(await client.auth.getUser()).user;
 checked(await client.rpc('arivu_join'));
 member=checked(await client.from('arivu_members').select('arivu_id,state').single());
 $('member-id').textContent=member.arivu_id;$('member-state').textContent=member.state;
 $('pair').disabled=member.state==='suspended';show('member',true);
 show('staff',checked(await client.rpc('arivu_is_staff')));
 if(member.state==='active'){
 const saved=checked(await client.from('arivu_progress').select('notes').maybeSingle());
 $('notes').value=saved?.notes||'';show('work',true);await files();
 }
 status(member.state==='active'?'Signed in. Save your work before leaving.':'Membership: '+member.state);
}
async function files(){
 const list=checked(await client.storage.from('arivu-work').list(user.id,{limit:100}));
 $('files').replaceChildren();
 for(const item of list){if(!item.id)continue;const li=document.createElement('li');const name=item.name.slice(37);
 li.append(document.createTextNode(name+' '));
 for(const action of ['Download','Delete']){const b=document.createElement('button');b.className='button button-outline';b.textContent=action;b.onclick=run(async()=>{
 const path=user.id+'/'+item.name;
 if(action==='Delete'){if(!confirm('Delete this saved file?'))return;checked(await client.storage.from('arivu-work').remove([path]));await files();status('File deleted.')}
 else{const blob=checked(await client.storage.from('arivu-work').download(path));const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);}
 });li.append(b);} $('files').append(li);}
}
async function init(){
 if(!enabled||!url||!key)return;
 const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm');
 client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:true}});
 client.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')recovering=true;if(event==='SIGNED_OUT'){recovering=false;clear();show('auth',true);status('Signed out.');}if(event==='PASSWORD_RECOVERY'||event==='INITIAL_SESSION')setTimeout(()=>refresh().catch(e=>status(e.message)),0);});
 $('login').onsubmit=run(async()=>{checked(await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value}));$('password').value='';await refresh();});
 $('signup').onclick=run(async()=>{if(!$('login').reportValidity())return;const result=checked(await client.auth.signUp({email:$('email').value.trim(),password:$('password').value,options:{emailRedirectTo:redirect}}));$('password').value='';if(result.session)await refresh();else status('Check your email for a confirmation link, then sign in.');});
 $('reset').onclick=run(async()=>{if(!$('email').reportValidity())return;checked(await client.auth.resetPasswordForEmail($('email').value.trim(),{redirectTo:redirect}));status('If an account exists, check your email for recovery instructions.');});
 $('recover-form').onsubmit=run(async()=>{checked(await client.auth.updateUser({password:$('new-password').value}));recovering=false;checked(await client.auth.signOut());clear();show('auth',true);status('Password updated. Sign in again.');});
 $('logout').onclick=run(async()=>{checked(await client.auth.signOut());clear();$('email').value='';show('auth',true);status('Signed out.');});
 $('refresh').onclick=run(refresh);
 $('pair').onclick=run(async()=>{$('pair-code').textContent=checked(await client.rpc('arivu_pair'))+' (valid for 10 minutes, single use)';});
 $('staff-form').onsubmit=run(async()=>{const id=checked(await client.rpc('arivu_redeem',{pair_code:$('staff-code').value.trim()}));$('staff-code').value='';status('Approved '+id);});
 $('notes-form').onsubmit=run(async()=>{checked(await client.from('arivu_progress').upsert({user_id:user.id,notes:$('notes').value,updated_at:new Date().toISOString()}));status('Learning notes saved.');});
 $('upload-form').onsubmit=run(async()=>{const f=$('file').files[0];if(!f||f.size>26214400)throw Error('Choose a file no larger than 25 MB.');const safe=f.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,120)||'work';checked(await client.storage.from('arivu-work').upload(user.id+'/'+crypto.randomUUID()+'-'+safe,f,{upsert:false,contentType:'application/octet-stream'}));$('file').value='';await files();status('File saved.');});
 addEventListener('pagehide',()=>clear());addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
}
init().catch(()=>status('Account service unavailable. Please try again later.'));
