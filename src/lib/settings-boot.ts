// Partagé entre le serveur (script de démarrage) et le client (réglages).
export const SETTINGS_KEY = 'ee.settings.v2';

/** Script lu avant l'affichage pour poser le thème et l'échiquier sans flash. */
export const THEME_BOOT = `(function(){try{var s=JSON.parse(localStorage.getItem('${SETTINGS_KEY}')||'{}');var t=s.theme||'system';if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var d=document.documentElement;d.dataset.theme=t;d.dataset.board=s.board||'encre';}catch(e){}})();`;
