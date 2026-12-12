let url,key,enabled,publicRegistration=false;
const $=id=>document.getElementById(id), show=(id,yes)=>{$(id).hidden=!yes}, t=s=>window.arivuT?window.arivuT(s):s, status=s=>{const el=$('status');el.dataset.arivuText=s;el.textContent=t(s);};
let students=[],studentOffset=0;
let client,user,member,recovering=false,busy=false,idleTimer;
const withTimeout=(promise,ms=15000)=>{let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Connection timed out. Please try again.')),ms)})]).finally(()=>clearTimeout(timer));};
const fetchTimed=(input,options={})=>{const controller=new AbortController();const relay=()=>controller.abort();if(options.signal?.aborted)relay();else options.signal?.addEventListener('abort',relay,{once:true});const timer=setTimeout(()=>controller.abort(),20000);return fetch(input,{...options,signal:controller.signal}).finally(()=>{clearTimeout(timer);options.signal?.removeEventListener('abort',relay);});};
const redirect='https://thearivuinitiative.org/arivu-id.html';
const callback=new URLSearchParams(location.hash.slice(1));
const callbackType=callback.get('type');
const callbackError=callback.get('error_code')||callback.get('error');
const hasCallback=callback.has('access_token')&&callback.has('refresh_token');
if(hasCallback||callbackError)history.replaceState(null,'',location.pathname);
let verifyMode='signup';
function openVerify(mode,email=''){
 verifyMode=mode;show('auth',false);show('email-verify',true);$('verify-email').value=email;$('verify-code').value='';
 $('verify-title').dataset.arivuText=mode==='recovery'?'Verify password reset':'Verify your email';$('verify-title').textContent=t($('verify-title').dataset.arivuText);
 status('Check your newest email for a verification code or link.');
}
const checked=r=>{if(r.error)throw r.error;return r.data};
const run=fn=>async e=>{e?.preventDefault();if(busy)return;busy=true;const trigger=e?.submitter||e?.currentTarget;const indicator=trigger?.tagName==='BUTTON'?trigger:$('status');indicator.dataset.busy='true';indicator.setAttribute('aria-busy','true');try{await fn()}catch(err){status(!navigator.onLine?'You are offline. Reconnect to save or retrieve your work.':document.documentElement.lang==='en'?(err.message||'Request failed. Try again.'):'Request failed. Try again.')}finally{busy=false;delete indicator.dataset.busy;indicator.removeAttribute('aria-busy')}};
function clear(){for(const id of ['auth','member','work','staff','recovery','retry-dashboard','email-verify'])show(id,false);$('verify-code').value='';$('verify-email').value='';$('notes').value='';$('files').replaceChildren();$('pair-code').textContent='';$('password').value='';$('new-password').value='';$('file').value='';$('staff-code').value='';$('member-id').textContent='';$('member-state').textContent='';$('student-list').replaceChildren();students=[];studentOffset=0;user=null;member=null;}
async function refresh(){
 clear();
 const session=checked(await client.auth.getSession()).session;
 if(recovering&&session){show('emergency-logout',true);resetIdle();show('recovery',true);status('Choose a new password');return}
 recovering=false;
 if(!session){show('emergency-logout',false);show('auth',true);status(publicRegistration?'Sign in or create an account.':'Private pilot: sign in with a staff-provisioned account.');return}
 show('emergency-logout',true);resetIdle();
 user=checked(await client.auth.getUser()).user;
 checked(await client.rpc('arivu_join'));
 member=checked(await client.from('arivu_members').select('arivu_id,state').single());
 $('member-id').textContent=member.arivu_id;$('member-state').dataset.arivuText=member.state;$('member-state').textContent=t(member.state);
 $('pair').disabled=member.state==='suspended';show('member',true);
 const staff=checked(await client.rpc('arivu_is_staff'));show('staff',staff);
 if(member.state==='active'){
 const saved=checked(await client.from('arivu_progress').select('notes').maybeSingle());
 $('notes').value=saved?.notes||'';show('work',true);
 }
 status(member.state==='active'?'Signed in. Save your work before leaving.':member.state);
 const tasks=[];if(staff)tasks.push(loadStudents());if(member.state==='active')tasks.push(files());const results=await Promise.allSettled(tasks);if(results.some(r=>r.status==='rejected'))status('Signed in. Some dashboard data could not load. Use Refresh status to try again.');
}
async function files(){
 const list=checked(await client.storage.from('arivu-work').list(user.id,{limit:100}));
 $('files').replaceChildren();
 for(const item of list){if(!item.id)continue;const li=document.createElement('li');const name=item.name.slice(37);
 li.append(document.createTextNode(name+' '));
 for(const action of ['Download','Delete']){const b=document.createElement('button');b.className='button button-outline';b.dataset.arivuText=action;b.textContent=t(action);b.onclick=run(async()=>{
 const path=user.id+'/'+item.name;
 if(action==='Delete'){if(!confirm(t('Delete this saved file?')))return;checked(await client.storage.from('arivu-work').remove([path]));await files();status('File deleted.')}
 else{const blob=checked(await client.storage.from('arivu-work').download(path));const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);}
 });li.append(b);} $('files').append(li);}
}
async function loadStudents(){
 students=checked(await client.rpc('arivu_staff_list',{page_offset:studentOffset}));
 renderStudents();
}
function renderStudents(){
 const list=$('student-list');list.replaceChildren();
 if(!students.length){const li=document.createElement('li');li.textContent=t('No members on this page.');list.append(li);}
 for(const m of students){const li=document.createElement('li'),label=document.createElement('span');label.textContent=m.arivu_id+' · '+t(m.state);li.append(label);
 if(m.state==='active'||m.state==='suspended'){const b=document.createElement('button');b.type='button';b.className='button button-outline';b.textContent=t(m.state==='active'?'Suspend':'Restore');b.onclick=run(async()=>{if(!confirm(t('Confirm membership change?')))return;checked(await client.rpc('arivu_staff_state',{target_id:m.arivu_id,new_state:m.state==='active'?'suspended':'active'}));await loadStudents();status('Membership updated.');});li.append(b);}
 list.append(li);}
 $('students-prev').disabled=studentOffset===0;$('students-next').disabled=students.length<100;
}
function resetIdle(){
 clearTimeout(idleTimer);
 if(!$('emergency-logout').hidden)idleTimer=setTimeout(()=>endSession('Signed out after 15 minutes of inactivity.'),15*60*1000);
}
async function endSession(message='Signed out.'){
 clearTimeout(idleTimer);recovering=false;clear();show('emergency-logout',false);$('email').value='';
 try{await client.auth.signOut({scope:'local'});}finally{try{sessionStorage.removeItem('arivu-language');}catch{}location.replace(location.pathname);}
}
async function init(){
 ({url,key,enabled,publicRegistration}=await import('./arivu-id-config.js?v=20261212-9'));
 if(!enabled||!url||!key){status('Sign-in is not configured. Contact Arivu staff.');return;}
 status('Connecting to Arivu ID…');$('status').dataset.busy='true';$('status').setAttribute('aria-busy','true');
 const {createClient}=await withTimeout(import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm'),8000).catch(async()=>{await withTimeout(new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://unpkg.com/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';script.onload=resolve;script.onerror=reject;document.head.append(script);}),8000);if(!window.supabase?.createClient)throw Error('Account library unavailable');return window.supabase;});
 client=createClient(url,key,{global:{fetch:fetchTimed},auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
 show('signup',publicRegistration);show('reset',publicRegistration);$('emergency-logout').onclick=()=>endSession();
 for(const event of ['pointerdown','keydown','touchstart'])addEventListener(event,resetIdle,{passive:true});
 client.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')recovering=true;if(event==='SIGNED_OUT'){recovering=false;clearTimeout(idleTimer);clear();show('emergency-logout',false);show('auth',true);status('Signed out.');}});
 $('login').onsubmit=run(async()=>{
 const button=$('login').querySelector('button[type=submit]');button.disabled=true;status('Signing in…');
 try{
 const result=checked(await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value}));
 if(!result.session)throw Error('No session returned. Please try again.');
 $('password').value='';
 try{await refresh();}catch(error){show('auth',false);show('emergency-logout',true);resetIdle();status('Signed in, but the account dashboard could not load. Use Retry dashboard or End this session.');show('retry-dashboard',true);}
 }catch(error){show('auth',true);$('password').value='';if(error.code==='email_not_confirmed'){openVerify('signup',$('email').value.trim());return;}throw error;}finally{button.disabled=false;}
 });
 $('signup').onclick=run(async()=>{if(!publicRegistration||!$('login').reportValidity())return;if($('password').value.length<12){status('Use a password with at least 12 characters.');return;}status('Creating your account…');const response=await client.auth.signUp({email:$('email').value.trim(),password:$('password').value,options:{emailRedirectTo:redirect}});$('password').value='';if(response.error){if(/email address not authorized|error sending confirmation email|email rate limit|over_email_send_rate_limit/i.test(response.error.message+' '+response.error.code)){status('Verification email could not be sent. Contact Arivu staff for help.');return;}throw response.error;}if(response.data.session)await refresh();else openVerify('signup',$('email').value.trim());});
 $('reset').onclick=run(async()=>{if(!publicRegistration||!$('email').reportValidity())return;checked(await client.auth.resetPasswordForEmail($('email').value.trim(),{redirectTo:redirect}));openVerify('recovery',$('email').value.trim());});
 $('verify-open').onclick=()=>openVerify('signup',$('email').value.trim());
 $('verify-back').onclick=()=>{show('email-verify',false);show('auth',true);$('verify-code').value='';$('verify-email').value='';status('Sign in or create an account.');};
 $('verify-resend').onclick=run(async()=>{if(!$('verify-email').reportValidity())return;const email=$('verify-email').value.trim();if(verifyMode==='recovery')checked(await client.auth.resetPasswordForEmail(email,{redirectTo:redirect}));else checked(await client.auth.resend({type:'signup',email,options:{emailRedirectTo:redirect}}));status('Check your newest email for a verification code or link.');});
 $('verify-form').onsubmit=run(async()=>{const result=checked(await client.auth.verifyOtp({email:$('verify-email').value.trim(),token:$('verify-code').value.trim(),type:verifyMode==='recovery'?'recovery':'signup'}));$('verify-code').value='';if(!result.session)throw Error('No session returned. Please try again.');recovering=verifyMode==='recovery';await refresh();if(!recovering)status('Email verified.');});
 $('recover-form').onsubmit=run(async()=>{checked(await client.auth.updateUser({password:$('new-password').value}));recovering=false;try{checked(await client.auth.signOut({scope:'global'}));}finally{try{sessionStorage.removeItem('arivu-language');}catch{}clear();location.replace(location.pathname+'?password-updated=1');}});
 $('logout').onclick=run(async()=>{await endSession();});
 $('refresh').onclick=run(refresh);
 $('retry-dashboard').onclick=run(async()=>{try{await refresh();}catch(error){show('retry-dashboard',true);throw error;}});
 $('pair').onclick=run(async()=>{$('pair-code').textContent=checked(await client.rpc('arivu_pair'))+' ('+t('Valid for 10 minutes, single use')+')';});
 $('staff-form').onsubmit=run(async()=>{const id=checked(await client.rpc('arivu_redeem',{pair_code:$('staff-code').value.trim()}));$('staff-code').value='';await loadStudents();status('Membership approved.');});
 $('students-refresh').onclick=run(loadStudents);
 $('students-prev').onclick=run(async()=>{studentOffset=Math.max(0,studentOffset-100);await loadStudents();});
 $('students-next').onclick=run(async()=>{studentOffset+=100;await loadStudents();});
 addEventListener('arivu-language-change',()=>{if(!$('staff').hidden)renderStudents();});
 addEventListener('offline',()=>status('You are offline. Reconnect to save or retrieve your work.'));
 $('notes-form').onsubmit=run(async()=>{checked(await client.from('arivu_progress').upsert({user_id:user.id,notes:$('notes').value,updated_at:new Date().toISOString()}));status('Learning notes saved.');});
 $('upload-form').onsubmit=run(async()=>{const f=$('file').files[0];if(!f||f.size>26214400)throw Error('Choose a file no larger than 25 MB.');const safe=f.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,120)||'work';checked(await client.storage.from('arivu-work').upload(user.id+'/'+crypto.randomUUID()+'-'+safe,f,{upsert:false,contentType:'application/octet-stream'}));$('file').value='';await files();status('File saved.');});
 addEventListener('pagehide',()=>clear());addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 $('login-fields').disabled=false;
 if(hasCallback||callbackError){if(callbackError){show('auth',true);status('This email link is invalid or already used. Request a new email, or sign in if already verified.');return;}try{checked(await client.auth.setSession({access_token:callback.get('access_token'),refresh_token:callback.get('refresh_token')}));recovering=callbackType==='recovery';}catch(error){show('auth',true);status('This email link is invalid or already used. Request a new email, or sign in if already verified.');return;}}
 try{await refresh();if(hasCallback&&!recovering)status('Email verified.');else if(new URLSearchParams(location.search).get('password-updated')==='1'){history.replaceState(null,'',location.pathname);status('Password updated. Sign in again.');}}catch(error){show('auth',false);show('emergency-logout',true);show('retry-dashboard',true);status('Account dashboard could not load. Use Retry dashboard or End this session.');}
}
init().catch(()=>{show('auth',true);$('login-fields').disabled=true;status('Account service could not load. Check your internet connection, disable any script blocker for this page, or reload.');show('retry-connection',true);}).finally(()=>{delete $('status').dataset.busy;$('status').removeAttribute('aria-busy');});
