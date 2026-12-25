// Local topic matching for both Curio views.
const TOPICS = {
  "Artificial Intelligence": ["artificial intelligence","machine learning","generative ai","large language model","llm","chatgpt","agentic","agent","automation","neural network","deep learning","prompt","model","robot"],
  "Psychology & Behaviour": ["psychology","behaviour","behavior","cognitive","bias","decision making","decision","motivation","emotion","habit","attention","memory","mental model","trust"],
  "Business & Leadership": ["leadership","management","team","organization","organisation","business","strategy","workplace","culture","execution","product management","innovation","customer","company"],
  "Science & Technology": ["science","technology","research","computer","software","data","physics","biology","engineering","algorithm","cybersecurity","climate","energy"],
  "Philosophy & Ideas": ["philosophy","meaning","ethics","stoic","wisdom","consciousness","existence","truth","purpose","morality","spirituality"],
  "Creativity & Design": ["design","creative","creativity","art","writing","music","story","storytelling","imagination","visual","aesthetic","innovation"],
  "Economics & Society": ["economics","economic","market","society","social","policy","finance","inequality","incentive","behavioural economics","behavioral economics","public good"]
};
const textOf = x => [x.title,x.description,x.selectedText,x.note].join(" ").toLowerCase();
// Titles, notes and highlights keep their original weighting. For unclassified
// saves only, try the saved page excerpt and common AI terms.
const topicWords=Object.entries(TOPICS).map(([name,words])=>[name,words.map(w=>({
 pattern:new RegExp('\\b'+w+'\\b','gi'),weight:w.includes(' ')?3:w.length<6?1:2
}))])
function matchTopic(text){
 let best='',max=0
 for(const [name,words] of topicWords){
  let score=0
  for(const {pattern,weight} of words)score+=(text.match(pattern)?.length||0)*weight
  if(score>max){max=score;best=name}
 }
 return best
}
function classify(item){
 const text=textOf(item).replace(/https?:\/\/\S+/g,' ')
 const topic=matchTopic(text)
 if(topic)return topic
 if(/\b(ai|agents|llms)\b/i.test(text))return 'Artificial Intelligence'
 const excerpt=String(item.sourceText||'').slice(0,3000).replace(/https?:\/\/\S+/g,' ')
 return (excerpt&&matchTopic(excerpt))||'Unsorted discoveries'
}
