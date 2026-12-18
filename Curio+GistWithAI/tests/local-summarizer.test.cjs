const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
test("Chrome Summarizer options explicitly declare English output and supported summary types",()=>{
 const code=fs.readFileSync(require.resolve("../popup.js"),"utf8");
 const fn=code.match(/^function optionsFor\(length\)\{.*\}$/m)?.[0];
 assert.ok(fn,"optionsFor exists");
 const opt=vm.runInNewContext(fn+";optionsFor");
 for(const length of ["short","medium","long"]){
   const o=opt(length);
   assert.equal(o.outputLanguage,"en");
   assert.equal(o.expectedContextLanguages[0],"en");
   assert.equal(o.type,length==="short"?"tldr":"key-points");
   assert.equal(o.length,length);
 }
 assert.ok(code.includes("Summarizer.availability(options)"));
 assert.equal((code.match(/Summarizer.create\(options\)/g)||[]).length,2);
});
