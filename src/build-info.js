// The HTML owns its build revision, so downloaded files retain their identity offline.
export function gameBuildRevision(doc=globalThis.document){
 const revision=doc?.querySelector('meta[name="game-build"]')?.content;
 return /^[0-9a-f]{7,40}$/.test(revision||'')?revision:'開發版';
}
export function gameBuildLabel(screen,doc=globalThis.document){
 const revision=gameBuildRevision(doc),decor=screen==='decor';
 return `<small data-game-version="${revision}" data-version-screen="${decor?'decor':'title'}" style="position:absolute;right:8px;${decor?'top:52px':'bottom:6px'};z-index:6;padding:2px 5px;border-radius:5px;background:#f8f5edb3;color:#655e52;font:10px/1.4 system-ui;pointer-events:none">版本 ${revision}${decor?' · 簡易佈置':''}</small>`;
}
