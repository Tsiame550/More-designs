'use strict';
// Never send sessions or email sign-in links to an unapproved request host.
function origin(value){try{const url=new URL(value);if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.pathname!=='/'||url.search||url.hash)return null;return url.origin;}catch{return null;}}
module.exports=function authFrontendOrigin(req,env=process.env){
 const fallback=origin(env.MAGIC_LINK_BASE_URL)||'http://localhost:3001';
 const allowed=new Set((env.CORS_ORIGINS||'http://localhost:5173,http://localhost:5174,http://localhost:3000,http://localhost:3001').split(',').map(value=>origin(value.trim())).filter(Boolean));
 allowed.add(fallback);
 const browserOrigin=origin(req.get('origin'));
 if(browserOrigin&&allowed.has(browserOrigin))return browserOrigin;
 // Proxies such as ngrok supply the external protocol/host. Accept only allowlisted origins.
 const host=String(req.get('x-forwarded-host')||req.get('host')||'').split(',')[0].trim();
 const protocol=String(req.get('x-forwarded-proto')||req.protocol||'http').split(',')[0].trim();
 const requested=origin(protocol+'://'+host);
 return requested&&allowed.has(requested)?requested:fallback;
};
