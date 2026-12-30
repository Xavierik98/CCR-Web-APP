// Le navigateur annonce une seule fois, à l'ouverture de la première page, que
// l'application est installable. Ce court script (placé dans la page) garde
// l'annonce : elle sert ensuite sur n'importe quel écran, même après la connexion.
export const INSTALL_SCRIPT = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.ccrInstall=e;dispatchEvent(new Event("ccr-install"))});addEventListener("appinstalled",function(){window.ccrInstall=null;dispatchEvent(new Event("ccr-install"))})`;
