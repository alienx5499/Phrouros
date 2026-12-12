import { waitForPageReady } from "./pageReady";

// Runs once the page markup is in (end of <body>), before React hydrates, so
// it works while scripts are still downloading. The loader is visible from the
// first paint (CSS default); this marks it off once waitForPageReady resolves
// (6 s at most). Body content is inert meanwhile so screen readers and tab
// skip it. It runs on a full document load only, never on client navigation.
export const LOADER_SCRIPT = `(function(){
var el=document.getElementById("site-loader");
if(!el)return;
var rest=[].slice.call(document.body.children).filter(function(n){return n!==el&&n.tagName!=="SCRIPT";});
rest.forEach(function(n){n.inert=true;});
function finish(){
rest.forEach(function(n){n.inert=false;});
el.setAttribute("data-state","off");
}
function settle(){setTimeout(finish,150);}
(${waitForPageReady.toString()})(document,6000).then(settle,settle);
})();`;
