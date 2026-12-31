/* TULPA RPG — primeira etapa de integração Supabase: autenticação real */
(()=>{
 const SUPABASE_URL='https://dougaphmszjinwkptlxz.supabase.co';
 const SUPABASE_PUBLISHABLE_KEY='sb_publishable_0Lh0nDU6H_cgz1wMBKbatA_wCxZSXrT';
 /* endereço completo do app (funciona em subpasta, ex.: josue224.github.io/tulpa-rpg/) */
 const APP_URL=location.origin+location.pathname.replace(/index\.html$/,'');
 /* link de "esqueci a senha" chega com type=recovery; guardado antes que o cliente limpe a URL */
 const RECOVERY_LINK=/type=recovery/.test(location.hash+location.search);
 const supabaseClient=window.supabase?.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{
   auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},
   /* o padrão (10/s) descartava mensagens do mapa, da voz e dos mini-games */
   realtime:{params:{eventsPerSecond:40}}
 });
 window.tulpaSupabase=supabaseClient;
 window.tulpaCloudUser=null;
 window.tulpaCloudRole=null;
 /* Recuperação de senha: quem abre o link do e-mail define a nova senha aqui */
 let recoveryShown=false;
 const showPasswordReset=()=>{
   if(recoveryShown||!supabaseClient)return;recoveryShown=true;
   const box=document.createElement('div');box.id='tulpaResetBox';
   box.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
   box.innerHTML=`<div class="panel" style="width:100%;max-width:380px"><h2 style="margin-bottom:8px">Criar nova senha</h2><p class="sub">Digite a nova senha da sua conta (mínimo de 8 caracteres).</p><div class="field" style="margin-top:10px"><input class="portal-input" id="tulpaNewPass" type="password" autocomplete="new-password" placeholder="Nova senha"></div><div class="field" style="margin-top:8px"><input class="portal-input" id="tulpaNewPass2" type="password" autocomplete="new-password" placeholder="Repita a nova senha"></div><p class="sub" id="tulpaResetMsg" style="margin-top:8px;color:var(--danger-text,#c0392b)"></p><div class="inline" style="margin-top:10px;gap:8px"><button class="btn primary" id="tulpaSaveNewPass" type="button">Salvar senha</button></div></div>`;
   document.body.appendChild(box);
   const msg=t=>{box.querySelector('#tulpaResetMsg').textContent=t};
   const btn=box.querySelector('#tulpaSaveNewPass');
   box.querySelector('#tulpaNewPass2').addEventListener('keydown',e=>{if(e.key==='Enter')btn.click()});
   btn.onclick=async()=>{
     const p1=box.querySelector('#tulpaNewPass').value,p2=box.querySelector('#tulpaNewPass2').value;
     if(p1.length<8){msg('A senha precisa ter pelo menos 8 caracteres.');return}
     if(p1!==p2){msg('As duas senhas não são iguais.');return}
     btn.disabled=true;msg('');
     try{
       const {error}=await supabaseClient.auth.updateUser({password:p1});
       if(error)throw error;
       box.remove();
       if(typeof toast==='function')toast('Senha alterada! Você já está conectado.');
     }catch(err){msg(err?.message||String(err))}finally{btn.disabled=false}
   };
 };
 supabaseClient?.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')setTimeout(showPasswordReset,0)});

 const el=id=>document.getElementById(id);
 const setCloudStatus=(msg,ok=false)=>{
   /* a pílula "Nuvem conectada / Tempo real conectado" saiu: repetia o indicador de sincronização (js/60l) e o estado de salvamento da ficha (#saveStatus). */
   window.tulpaCloudMsg=msg;window.tulpaCloudOk=!!ok;
 };
 const showAuthError=err=>{
   console.error('[Tulpa/Supabase]',err);
   const msg=err?.message||'Não foi possível concluir a operação.';
   if(typeof toast==='function')toast(msg);
   else alert(msg);
 };
 const normalizeProfileRole=value=>{
  const normalized=String(value??'').trim().toLocaleLowerCase('pt-BR')
   .normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s_-]+/g,'');
  if(['master','mestre','gamemaster','gm'].includes(normalized))return 'master';
  if(['player','jogador'].includes(normalized))return 'player';
  return null;
 };
 window.tulpaNormalizeProfileRole=normalizeProfileRole;
 const fetchProfile=async user=>{
   const {data:profile,error}=await supabaseClient.from('profiles').select('id,display_name,role').eq('id',user.id).single();
   if(error)throw error;
   return profile;
 };
 /* openDashboard e as telas que ele abre são substituídas pelos <script> que vêm depois deste.
    Com a sessão guardada, o banco podia responder antes de eles carregarem: valia a versão local, de lista vazia.
    Quem abre o painel sozinho espera aqui o último <script> e os inícios ligados ao DOMContentLoaded. */
 const appReady=new Promise(done=>{
   if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(done,0),{once:true});
   else done();
 });
 window.tulpaAppReady=appReady;
 const finishLogin=async(user)=>{
   const profile=await fetchProfile(user);
   const role=normalizeProfileRole(profile.role);
   if(!role)throw new Error('Função do perfil não reconhecida. Confira o campo profiles.role no Supabase.');
   await appReady;
   window.tulpaCloudUser=user;
   window.tulpaCloudRole=role;
   // User UUID replaces local PIN identity. It is stable across browsers/devices.
   abrindo(false);
   openDashboard(role,user.id);
   setCloudStatus('Nuvem conectada · '+(user.email||''),true);
   if(typeof toast==='function')toast('Sessão conectada: '+(profile.display_name||user.email));
 };
 window.tulpaFinishLogin=finishLogin;

 /* Entrar e criar conta moram na capa (#portalHome). O papel (Mestre ou jogador) vem sempre de
    profiles.role em finishLogin; por isso ninguém escolhe papel aqui. */
 const CRU=/^sb-.*-auth-token/;
 const abrindo=on=>document.body.classList.toggle('p-abrindo',!!on);
 const dizer=(t,ok)=>{const m=el('pMsg');if(!m)return;m.textContent=t||'';m.hidden=!t;m.classList.toggle('ok',!!ok)};
 const traduz=err=>{
   const m=String(err?.message||'');
   if(/invalid login credentials/i.test(m))return'E-mail ou senha não conferem. Confira os dois ou use "Esqueci a senha".';
   if(/email not confirmed/i.test(m))return'Falta confirmar o e-mail. Abra o link que enviamos ou peça outro em "Criar conta".';
   if(/already registered/i.test(m))return'Já existe uma conta com esse e-mail. Use "Entrar".';
   if(/rate limit|too many/i.test(m))return'Muitas tentativas seguidas. Espere um minuto e tente de novo.';
   if(/failed to fetch|network/i.test(m))return'Sem conexão com o servidor. Confira a internet e tente de novo.';
   return m||'Não foi possível concluir. Tente de novo.';
 };
 const modo=nome=>{
   const criar=nome==='criar';
   document.querySelectorAll('#loginFields .p-criar').forEach(e=>{e.hidden=!criar});
   document.querySelectorAll('#loginFields .p-entrar').forEach(e=>{e.hidden=criar});
   [['pAbaEntrar',!criar],['pAbaCriar',criar]].forEach(([id,on])=>{const b=el(id);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});
   el('loginFields').setAttribute('aria-labelledby',criar?'pAbaCriar':'pAbaEntrar');
   const s=el('tulpaAuthPassword');s.autocomplete=criar?'new-password':'current-password';s.placeholder=criar?'Pelo menos 8 caracteres':'';
   dizer('');
 };
 loginScreen=function(role){
   portalRole=role||'player';abrindo(false);
   if(typeof showPortalPart==='function')showPortalPart('portalHome');else portalHome();
   modo('entrar');el('tulpaAuthEmail').focus();
 };
 {
   const email=()=>el('tulpaAuthEmail').value.trim().toLowerCase(),password=()=>el('tulpaAuthPassword').value;
   const emailOk=()=>/^[^\s@]+@[^\s@]+$/.test(email());
   /* um pedido por vez; o erro fica escrito no formulário, não só num aviso que some */
   const pedido=async(id,fn)=>{
     dizer('');
     if(!supabaseClient){dizer('O serviço de contas não carregou. Confira a internet e recarregue a página.');return}
     const b=el(id);b.disabled=true;b.setAttribute('aria-busy','true');
     try{await fn()}catch(err){console.error('[Tulpa/Supabase]',err);dizer(traduz(err))}
     finally{b.disabled=false;b.removeAttribute('aria-busy')}
   };
   const faltaEmail=t=>{if(emailOk())return false;dizer(t||'Escreva o e-mail da conta.');el('tulpaAuthEmail').focus();return true};
   const entrar=()=>{
     if(faltaEmail())return;
     if(!password()){dizer('Escreva a senha.');el('tulpaAuthPassword').focus();return}
     return pedido('tulpaSignIn',async()=>{
       const {data,error}=await supabaseClient.auth.signInWithPassword({email:email(),password:password()});
       if(error)throw error;
       await finishLogin(data.user);el('tulpaAuthPassword').value='';
     });
   };
   const criar=()=>{
     if(faltaEmail('Escreva um e-mail válido.'))return;
     if(password().length<8){dizer('A senha precisa ter pelo menos 8 caracteres.');el('tulpaAuthPassword').focus();return}
     return pedido('tulpaSignUp',async()=>{
       const display_name=el('tulpaAuthName').value.trim()||email().split('@')[0];
       const {data,error}=await supabaseClient.auth.signUp({email:email(),password:password(),options:{emailRedirectTo:APP_URL,data:{display_name}}});
       if(error)throw error;
       if(data.session){await finishLogin(data.user)}
       else dizer('Conta criada. Abra o link de confirmação que enviamos para '+email()+' e depois entre com a sua senha.',true);
     });
   };
   el('loginFields').addEventListener('submit',e=>{e.preventDefault();el('tulpaSignIn').hidden?criar():entrar()});
   el('tulpaSignUp').onclick=criar;
   /* com o botão de entrar escondido, o Enter não envia sozinho */
   el('loginFields').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&el('tulpaSignIn').hidden){e.preventDefault();criar()}});
   el('tulpaResendConfirm').onclick=()=>{if(faltaEmail('Escreva o e-mail do cadastro.'))return;pedido('tulpaResendConfirm',async()=>{
     const {error}=await supabaseClient.auth.resend({type:'signup',email:email(),options:{emailRedirectTo:APP_URL}});
     if(error)throw error;
     dizer('Se houver um cadastro esperando confirmação, enviamos outro link. Olhe também o spam.',true);
   })};
   el('tulpaForgot').onclick=()=>{if(faltaEmail('Escreva o seu e-mail acima e toque de novo em "Esqueci a senha".'))return;pedido('tulpaForgot',async()=>{
     const {error}=await supabaseClient.auth.resetPasswordForEmail(email(),{redirectTo:APP_URL});
     if(error)throw error;
     dizer('Se esse e-mail tiver conta, enviamos um link para criar outra senha. Olhe também o spam.',true);
   })};
   el('pVerSenha').onclick=()=>{const s=el('tulpaAuthPassword'),v=s.type==='password';s.type=v?'text':'password';el('pVerSenha').setAttribute('aria-pressed',v);el('pVerSenha').textContent=v?'Esconder':'Mostrar'};
   el('pAbaEntrar').onclick=()=>modo('entrar');el('pAbaCriar').onclick=()=>modo('criar');
   el('pAbaEntrar').parentNode.addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();const b=e.target.id==='pAbaEntrar'?'pAbaCriar':'pAbaEntrar';el(b).click();el(b).focus()});
   /* sessão guardada: a capa diz que está abrindo, em vez de pedir a senha por um instante */
   try{if(supabaseClient&&Object.keys(localStorage).some(k=>CRU.test(k))){abrindo(true);setTimeout(()=>abrindo(false),9000)}}catch(e){}
 }
 // Logout really terminates the Supabase session.
 const logout=el('portalLogout');
 if(logout)logout.onclick=async()=>{
   try{await supabaseClient.auth.signOut()}catch(err){showAuthError(err)}
   window.tulpaCloudUser=null;window.tulpaCloudRole=null;portalRole='';window.currentPlayerId=null;
   setCloudStatus('Desconectado');portalHome();
 };
 // Restore a persisted session when this app is opened on another browser/device.
 (async()=>{
   if(!supabaseClient){setCloudStatus('Cliente Supabase indisponível');dizer('O serviço de contas não carregou. Confira a internet e recarregue a página.');return}
   setCloudStatus('Conectando à nuvem…');
   try{
     const {data:{session}}=await supabaseClient.auth.getSession();
     if(session?.user){if(RECOVERY_LINK)showPasswordReset();await finishLogin(session.user)}
     else{abrindo(false);setCloudStatus('Não conectado')}
   }catch(err){console.error(err);abrindo(false);dizer(traduz(err));setCloudStatus('Falha na autenticação')}
 })();
})();
