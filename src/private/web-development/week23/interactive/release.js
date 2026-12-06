(function (root) {
const gates=['tests','build','backup','restore','migration','smoke','rollback'];
const initialGit=()=>({main:0,feature:0,conflict:false,merged:false});
function gitStep(s,a){s={...s}; if(s.merged)return s; if(a==='feature'&&!s.conflict)s.feature=1; if(a==='main'&&!s.conflict)s.main=1; if(a==='merge'&&s.main&&s.feature)s.conflict=true; if(a==='resolve'&&s.conflict){s.conflict=false;s.merged=true;}return s;}
function build({approved,lock,clean}){return approved&&lock&&clean;}
function run({built,nonroot,loopback}){return built&&nonroot&&loopback;}
function missing(e){return gates.filter(k=>e[k]!==true);}
function errorRate(total,failed){if(!Number.isInteger(total)||!Number.isInteger(failed)||total<0||failed<0||failed>total)throw Error('Invalid counts');return total===0?null:failed/total*100;}
const scenarios={healthy:{health:200,ready:200,total:20,failed:0,ms:120,log:'INFO request completed',action:'observe'},dependency:{health:200,ready:503,total:20,failed:5,ms:180,log:'WARN dependency unavailable',action:'dependency'},slow:{health:200,ready:200,total:20,failed:0,ms:900,log:'WARN response budget exceeded',action:'timing'}};
const api={gates,initialGit,gitStep,build,run,missing,errorRate,scenarios}; if(typeof module!=='undefined')module.exports=api;else root.Release=api;
})(typeof globalThis!=='undefined'?globalThis:this);
