/* ===================================================================
   TULPA · ETAPA 11 — Notas de atualização & guia completo
   Abre pelo botão em destaque do menu ⚙ Aparência. Mostra a versão do
   site (meta tulpa-build), avisa quando há novidade (ponto no ⚙ e aviso
   rápido) e reúne, em abas com busca, tudo o que o sistema faz.
   Cada tópico leva uma etiqueta: Exclusivo do Mestre, Jogadores ou Todos.
   Aqui fica só o que a abertura precisa (versão, ponto de novidade e aviso).
   O texto e a janela estão em js/24b-guia-texto.js, baixado ao abrir (js/60d).
   =================================================================== */
const SEEN11='tulpa_seen_version';
const build11=()=>{const m=document.querySelector('meta[name="tulpa-build"]');return(m&&m.content&&m.content.trim())||T3.build||'desconhecida'};
const seen11=()=>{try{return localStorage.getItem(SEEN11)||''}catch(e){return''}};
const isNew11=()=>seen11()!==build11();
function news11(){document.body.dataset.news=isNew11()?'1':'0'}
T3.guideNews=isNew11;
T3.openGuide=async tab=>{if(await T3.sob('guia',{t:'Abrindo o guia'}))openGuide11(tab)};
/* ponto de novidade no ⚙ e aviso rápido (só para quem já tinha visitado antes) */
news11();
setTimeout(()=>{try{if(seen11()&&isNew11()&&!sessionStorage.getItem('tulpa_news_toast')){sessionStorage.setItem('tulpa_news_toast','1');toast('✨ O site foi atualizado. Veja as novidades em ⚙ → 📜 Notas de Atualização.')}}catch(e){}},2600);


