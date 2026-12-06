'use strict';
const Bio11 = (()=>{
 const integer=(v,min,max)=>{if(!Number.isInteger(v)||v<min||v>max)throw new RangeError('Value outside model range');return v};
 const chromosomes=n=>{integer(n,2,48);if(n%2)throw new RangeError('Use an even paired count');return {mitosis:[n,n],meiosis:[n/2,n/2,n/2,n/2],fertilisation:n}};
 const cross=(a,b)=>{if(!['PP','Pp','pp'].includes(a)||!['PP','Pp','pp'].includes(b))throw new RangeError('Invalid parent');const grid=[...a].flatMap(x=>[...b].map(y=>[x,y].sort().join('')));return {grid,white:grid.filter(x=>x==='pp').length*25,purple:grid.filter(x=>x!=='pp').length*25}};
 const selection=(light,dark,background)=>{integer(light,0,100);integer(dark,0,100);if(!['light','dark'].includes(background))throw new RangeError('Invalid background');const l=Math.round(light*(background==='light'?.75:.25)),d=Math.round(dark*(background==='dark'?.75:.25));return {light:l,dark:d,share:l+d?d/(l+d)*100:null}};
 const frequency=(part,total)=>{integer(total,1,200);integer(part,0,total);return part/total*100};
 const energy=(initial,p1,p2)=>{integer(initial,0,10000);integer(p1,0,100);integer(p2,0,100);const second=initial*p1/100;return [initial,second,second*p2/100]};
 const population=(start,births,deaths,arrivals,departures)=>{[start,births,deaths,arrivals,departures].forEach(v=>integer(v,0,1000));const n=start+births-deaths+arrivals-departures;if(n<0)throw new RangeError('More removals than available individuals');return n};
 const plots=Object.freeze([3,5,4,8,2,7,3,4,6,1,5,3,4,2,8,6]);
 const sample=(indices,area=100)=>{integer(area,16,1000);if(new Set(indices).size!==indices.length)throw new RangeError('Duplicate plot');indices.forEach(i=>integer(i,0,15));const sum=indices.reduce((s,i)=>s+plots[i],0);return {sum,density:indices.length?sum/indices.length:null,estimate:indices.length?sum/indices.length*area:null}};
 const stats=values=>{if(!Array.isArray(values)||!values.length||values.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0))throw new RangeError('Use nonnegative finite measurements');return {mean:values.reduce((a,b)=>a+b,0)/values.length,range:Math.max(...values)-Math.min(...values)}};
 return {chromosomes,cross,selection,frequency,energy,population,plots,sample,stats};
})();
if(typeof module!=='undefined')module.exports=Bio11;

export { Bio11 };
