(function(root){
'use strict';
const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a};
const fraction=(a,b)=>{if(!Number.isInteger(a)||!Number.isInteger(b)||b<=0)throw Error('Use integer numerator and positive denominator');const g=gcd(a,b);return [a/g,b/g]};
const addFractions=(a,b,c,d)=>{if(!Number.isInteger(b)||!Number.isInteger(d)||b<=0||d<=0)throw Error('Denominators must be positive');return fraction(a*d+c*b,b*d)};
const move=(start,change)=>start+change;
const share=(total,a,b)=>{if(total<0||a<=0||b<=0)throw Error('Use nonnegative total and positive parts');return [total*a/(a+b),total*b/(a+b)]};
const solve=(a,b,c)=>{if(a===0)throw Error('Coefficient must be nonzero');return (c-b)/a};
const straight=(angle)=>{if(angle<0||angle>180)throw Error('Angle outside 0–180');return 180-angle};
const rectangle=(l,w)=>{if(l<=0||w<=0)throw Error('Lengths must be positive');return {area:l*w,perimeter:2*(l+w)}};
const stats=(xs)=>{if(!xs.length||xs.some(x=>!Number.isFinite(x)))throw Error('Use at least one finite value');let sorted=[...xs].sort((a,b)=>a-b),n=xs.length,counts=new Map;for(let x of xs)counts.set(x,(counts.get(x)||0)+1);let max=Math.max(...counts.values());return {mean:xs.reduce((a,b)=>a+b,0)/n,median:n%2?sorted[(n-1)/2]:(sorted[n/2-1]+sorted[n/2])/2,range:sorted[n-1]-sorted[0],modes:max===1?[]:[...counts.entries()].filter(x=>x[1]===max).map(x=>x[0]).sort((a,b)=>a-b)}};
const probability=(heads,n)=>{if(!Number.isInteger(heads)||!Number.isInteger(n)||n<0||heads<0||heads>n)throw Error('Invalid trial counts');return n===0?null:heads/n};
const toss=(count,random=Math.random)=>Array.from({length:count},()=>random()<.5?'H':'T');
const api={gcd,fraction,addFractions,move,share,solve,straight,rectangle,stats,probability,toss};if(typeof module!=='undefined')module.exports=api;else root.Math8=api;
})(typeof globalThis!=='undefined'?globalThis:this);
