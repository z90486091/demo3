#!/usr/bin/env node
const {setMode,readMode,clearMode,writeHookOutput}=require("./ponytail-runtime"),{getDefaultMode}=require("./ponytail-config"),{getPonytailInstructions}=require("./ponytail-instructions");
const mode=readMode()||getDefaultMode();
if(mode==="off"){clearMode();process.exit(0)}
try{setMode(mode)}catch(e){}
try{writeHookOutput("SessionStart",mode,getPonytailInstructions(mode))}catch(e){}