(() => {
  const STOP = new Set(("a an the and or but if then than so because as at by for from in into of on onto to up with without is are was were be been being it its this that these those they them their we our you your he she his her i me my not no do does did can could may might should would will just very more most less much many some any each other such also about page article read reading use used using based make makes made get gets got one two first second new same own" ).split(/\s+/));
  const clean = value => String(value || "").replace(/\[\s*\d{1,3}\s*\]/g, " ").replace(/\s+/g, " ").trim();
  const words = value => (clean(value).toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []).filter(w => !STOP.has(w));
  function splitSentences(text) {
    return clean(text).replace(/([.!?])\s+(?=[A-Z0-9“"'(])/g, "$1\n").split(/\n+/).map(s => s.trim()).filter(s => s.length >= 45 && s.length <= 650);
  }
  function offlineSummary(text, length="short") {
    const sentences = splitSentences(text);
    if (!sentences.length) return [];
    const freq = new Map();
    sentences.forEach(s => words(s).forEach(w => freq.set(w, (freq.get(w)||0)+1)));
    const max = Math.max(1, ...freq.values());
    const limit = length === "short" ? 3 : length === "medium" ? 5 : 8;
    const ranked = sentences.map((sentence,index) => {
      const ws = words(sentence); const unique = [...new Set(ws)];
      const tf = unique.reduce((sum,w)=>sum+(freq.get(w)||0)/max,0) / Math.max(1,Math.sqrt(unique.length));
      const early = 1 + .22 * (1 - index / Math.max(1,sentences.length));
      const lengthPenalty = sentence.length < 75 ? .82 : sentence.length > 360 ? .78 : 1;
      return {sentence,index,score:tf*early*lengthPenalty, tokens:new Set(unique)};
    }).sort((a,b)=>b.score-a.score);
    const chosen=[];
    for (const item of ranked) {
      const duplicate = chosen.some(c => {const overlap=[...item.tokens].filter(w=>c.tokens.has(w)).length;return overlap/Math.max(1,Math.min(item.tokens.size,c.tokens.size))>.78;});
      if (!duplicate) chosen.push(item);
      if (chosen.length>=limit) break;
    }
    return chosen.sort((a,b)=>a.index-b.index).map(x=>x.sentence);
  }
  function parsePoints(text) {
    const lines = String(text||"").split(/\n+/).map(x=>x.trim()).filter(Boolean);
    const bullets = lines.map(x=>x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/,"").trim()).filter(x=>x.length>25);
    return bullets.length ? bullets : splitSentences(text).slice(0,8);
  }
  function readingMinutes(text) { return Math.max(1,Math.ceil((String(text||"").trim().split(/\s+/).filter(Boolean).length)/220)); }
  function gistMinutes(points) { return Math.max(1,Math.ceil(points.join(" ").split(/\s+/).filter(Boolean).length/220)); }
  window.CurioGistLib = { clean, words, offlineSummary, parsePoints, readingMinutes, gistMinutes };
})();
