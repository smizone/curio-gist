const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync(require.resolve("../popup.js"),"utf8");
function setup(){
  const ids=["jsonActions","jsonExportStatus","copyJsonBtn","downloadJsonBtn","streamText"];
  const nodes=Object.fromEntries(ids.map(id=>[id,{hidden:id==="jsonActions",textContent:""}]));
  let copied, blob, clicked=false, filename;
  const ctx=vm.createContext({
    $:id=>nodes[id],navigator:{clipboard:{writeText:async text=>{copied=text}}},
    Blob,URL:{createObjectURL:b=>{blob=b;return "blob:test"},revokeObjectURL(){}},
    document:{createElement:()=>({click(){clicked=true;filename=this.download},remove(){}}),body:{appendChild(){}}},
    setTimeout:()=>0
  });
  vm.runInContext(code.slice(code.indexOf("let validatedJsonText"),code.indexOf("const setStatus")),ctx);
  return {nodes,ctx,exported:()=>({copied,blob,clicked,filename})};
}
test("JSON can be copied and downloaded only after successful export state, and reset clears it",async()=>{
  const {nodes,ctx,exported}=setup();
  await nodes.copyJsonBtn.onclick();nodes.downloadJsonBtn.onclick();
  assert.equal(exported().clicked,false);assert.equal(exported().copied,undefined);
  const valid={summary:"A public article.",key_points:[{point:"A point",source_quote:"A quote"}]};
  ctx.data=valid;vm.runInContext("showJsonExport(data)",ctx);
  assert.equal(nodes.jsonActions.hidden,false);
  assert.deepEqual(JSON.parse(nodes.streamText.textContent),valid);
  await nodes.copyJsonBtn.onclick();nodes.downloadJsonBtn.onclick();
  const e=exported();
  assert.deepEqual(JSON.parse(e.copied),valid);
  assert.deepEqual(JSON.parse(await e.blob.text()),valid);
  assert.ok(e.filename.startsWith("curio-gist-")&&e.filename.endsWith(".json"));
  vm.runInContext("resetJsonExport()",ctx);
  assert.equal(nodes.jsonActions.hidden,true);
  assert.equal(vm.runInContext("validatedJsonText",ctx),"");
});
test("actual popup activates export only in the validated-success branch and resets on new generation",()=>{
  assert.equal((code.match(/showJsonExport\(result\.data\)/g)||[]).length,1);
  assert.match(code,/if\(result\.success\)\{[\s\S]*?showJsonExport\(result\.data\);[\s\S]*?\}else\{/);
  assert.match(code,/resetJsonExport\(\);busy=true;\$\("cloudGenerate"\)/);
  assert.match(code,/async function runOffline\(\)\{if\(!pageData\)return;resetJsonExport\(\)/);
});
