const path=require("path"),os=require("os"),fs=require("fs");
const getConfigPath=()=>path.join(process.env.XDG_CONFIG_HOME||path.join(os.homedir(),".config"),"ponytail","config.json");
module.exports={
  getClaudeDir:()=>process.env.CLAUDE_CONFIG_DIR||path.join(os.homedir(),".claude"),
  getDefaultMode:()=>{
    try{
      const cfg=JSON.parse(fs.readFileSync(getConfigPath(),"utf8"));
      return cfg.defaultMode||"full";
    }catch(e){ return "full"; }
  },
  writeDefaultMode:(m)=>{
    const p=getConfigPath();
    let cfg={};
    try{ cfg=JSON.parse(fs.readFileSync(p,"utf8")); }catch(e){}
    cfg.defaultMode=m;
    if(!fs.existsSync(path.dirname(p)))fs.mkdirSync(path.dirname(p),{recursive:true});
    fs.writeFileSync(p,JSON.stringify(cfg,null,2));
  },
  isDeactivationCommand:e=>/stop ponytail|normal mode/i.test(e)
};