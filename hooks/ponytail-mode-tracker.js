const {setMode,readMode,clearMode,writeHookOutput}=require("./ponytail-runtime");
const {isDeactivationCommand,getDefaultMode,writeDefaultMode}=require("./ponytail-config");
let input="",done=!1;
function finish(){if(done)return;done=!0}
setTimeout(()=>{finish();process.exit(0)},1e3);
process.stdin.on("data",e=>input+=e);
process.stdin.on("error",()=>{finish();process.exit(0)});
process.stdin.on("end",()=>{
  try{
    const data=JSON.parse(input.replace(/^\uFEFF/,"")),prompt=(data.prompt||"").trim().toLowerCase();
    if(isDeactivationCommand(prompt)){
      clearMode();
      writeHookOutput("UserPromptSubmit","off","PONYTAIL MODE OFF");
      finish();process.exit(0);
    }
    if(/^[/@$]ponytail/.test(prompt)){
      const parts=prompt.split(/\s+/),arg=parts[1];
      if("mysub"===arg){
        writeHookOutput("UserPromptSubmit",readMode()||"off","MYSUB DONE");
        finish();process.exit(0);
      }
      if(arg==="default"){
        const dmode=parts[2];
        if(["off","lite","full","ultra"].includes(dmode)){
          writeDefaultMode(dmode);
          writeHookOutput("UserPromptSubmit",dmode,"PONYTAIL DEFAULT SET");
        }
        finish();process.exit(0);
      }
      if(["lite","full","ultra"].includes(arg)){
        setMode(arg);
      }else if(arg==="off"){
        clearMode();
      }else if(!arg){
        const m=readMode()||(getDefaultMode()==="off"?"full":getDefaultMode());
        if(!readMode())setMode(m);
      }
      writeHookOutput("UserPromptSubmit",readMode()||"off","<NOTICE>");
    }
  }catch(e){}
  finish();process.exit(0);
});