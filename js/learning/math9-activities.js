// MORE Grade 9 interactive activities, adapted from the approved standalone lab package.
// No external scripts, grading claims, or learner information in the models.
const C={ink:'#24374e',blue:'#2864a7',teal:'#007e80',gold:'#ca7a25',pale:'#e8f3fa'};
const line=(x,y,X,Y,c=C.ink,w=2,extra='')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
const txt=(x,y,t,c=C.ink,size=16)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-size="${size}" font-family="system-ui,sans-serif">${t}</text>`;
const circle=(x,y,r,fill=C.blue,stroke=C.blue)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const rect=(x,y,w,h,c=C.pale)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="${C.blue}" rx="5"/>`;
const arr=(x,y,X,Y,c=C.teal)=>line(x,y,X,Y,c,3,'marker-end="url(#a)"');
const svg=(s,label)=>`<svg class="labsvg" viewBox="0 0 640 320" role="img" aria-label="${label}"><defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10Z" fill="#007e80"/></marker></defs><rect width="640" height="320" rx="12" fill="#f5f9fc"/>${s}</svg>`;
const cfg={
  1:{task:'Move the number from 1 to 12. Predict: is it even, a multiple of 3, both, or neither?',controls:[['n','Number',1,12,6]],run:({n})=>{let a=n%2===0,b=n%3===0,place=a&&b?[320,155]:a?[240,155]:b?[400,155]:[520,260];return [svg(circle(270,155,100,'#dcebf9',C.blue)+circle(370,155,100,'#d9eee988',C.teal)+txt(220,70,'Even')+txt(420,70,'Multiple of 3')+circle(...place,23,C.gold,C.gold)+txt(place[0],place[1]+6,n,'#fff'),'Venn diagram showing number membership'),`${n} is ${a?'even':'not even'} and ${b?'a multiple of 3':'not a multiple of 3'}. ${a&&b?'It belongs to the intersection.':!a&&!b?'It is outside both sets.':'It belongs to just one set.'}`]}},
  4:{task:'Predict the endpoint before moving either slider. A positive change moves right and a negative change moves left.',controls:[['start','Start',-6,6,-3],['change','Change',-6,6,5]],run:({start,change})=>{const X=v=>320+22*v;let s=line(45,170,595,170);for(let i=-12;i<=12;i++)s+=line(X(i),164,X(i),176)+txt(X(i),195,i,C.ink,11);s+=circle(X(start),170,6,C.blue)+circle(X(start+change),170,6,C.teal);if(change!==0)s+=arr(X(start),120,X(start+change),120)+line(X(start),120,X(start),160,C.blue)+line(X(start+change),120,X(start+change),160,C.teal);s+=txt(320,78,`${start} + (${change}) = ${start+change}`,C.ink,22);return [svg(s,'Movement on number line'),`Endpoint: ${start+change}. ${change===0?'Zero means no movement.':change>0?'Move right.':'Move left.'}`]}},
  9:{task:'Change the first term and the common difference. Predict term 6 before changing the number of terms.',controls:[['a','First term',-5,8,4],['d','Common difference',-3,5,3],['n','Number of terms',2,8,6]],run:({a,d,n})=>{let s='';for(let i=0;i<n;i++){const x=42+i*70;s+=rect(x,130,60,58)+txt(x+30,166,a+i*d)+txt(x+30,211,`T${i+1}`,C.ink,13);if(i<n-1)s+=txt(x+65,111,`${d>=0?'+':''}${d}`,C.teal,13)}return [svg(s,'Sequence terms and differences'),`Tₙ = ${a} + (n − 1) × (${d}). Term ${n} is ${a+(n-1)*d}. There are ${n-1} jumps.`]}},
  15:{task:'Choose a coefficient and a constant. Predict the solution to ax+b=c. Check how doing equal operations preserves balance.',controls:[['a','Coefficient a',1,6,3],['b','Constant b',-5,10,2],['c','Right side c',-10,30,17]],run:({a,b,c})=>{const x=(c-b)/a;let s=line(105,160,535,160,C.ink,4)+`<polygon points="320,160 275,245 365,245" fill="#dcebf9" stroke="${C.ink}"/>`+rect(120,103,150,55)+rect(370,103,150,55,'#d9eee9')+txt(195,138,`${a}x + (${b})`)+txt(445,138,c)+txt(320,280,`${a}x = ${c-b}`,C.teal,22);return [svg(s,'Equation balance'),`Subtract (${b}) from both sides: ${a}x = ${c-b}. Divide by ${a}: x = ${c-b}/${a} ≈ ${Number(x.toFixed(4))}. Substitution gives ${c}.`]}},
  17:{task:'Predict what a positive, negative or zero gradient does. Change the gradient and intercept to see the line.',controls:[['m','Gradient m',-4,4,2],['c','Intercept c',-4,4,1]],run:({m,c})=>{const X=x=>320+x*26,Y=y=>160-y*13;let s='<clipPath id="plot"><rect x="55" y="24" width="530" height="272"/></clipPath>';for(let i=-10;i<=10;i++){s+=line(X(i),30,X(i),290,'#dce5ed',1);s+=line(60,Y(i),580,Y(i),'#dce5ed',1)}s+=line(60,Y(0),580,Y(0))+line(X(0),30,X(0),290)+txt(596,164,'x')+txt(335,22,'y');for(let i=-10;i<=10;i+=2){if(i!==0){s+=txt(X(i),177,i,C.ink,11)+txt(306,Y(i)+4,i,C.ink,11)}}s+=`<g clip-path="url(#plot)">${line(X(-10),Y(-10*m+c),X(10),Y(10*m+c),C.teal,3)}</g>`+circle(X(0),Y(c),5,C.gold,C.gold);return [svg(s,'Straight line graph with axis scales'),`y = ${m}x + (${c}). When x increases by 1, y changes by ${m}. At x=0, y=${c}. Notice the axes have different scales.`]}},
  25:{task:'Move the point and choose a mirror axis. Predict the reflected coordinates.',controls:[['x','x coordinate',-5,5,3],['y','y coordinate',-5,5,2],['axis','Mirror axis (0 = y, 1 = x)',0,1,0]],run:({x,y,axis})=>{const a=axis?x:-x,b=axis?-y:y,X=v=>320+v*26,Y=v=>160-v*26;let s='';for(let i=-5;i<=5;i++){s+=line(X(i),30,X(i),290,'#dce5ed',1)+line(190,Y(i),450,Y(i),'#dce5ed',1);if(i!==0)s+=txt(X(i),177,i,C.ink,11)+txt(307,Y(i)+4,i,C.ink,11)}s+=line(175,160,465,160,axis?C.gold:C.ink,axis?4:2)+line(320,18,320,302,axis?C.ink:C.gold,axis?2:4)+line(X(x),Y(y),X(a),Y(b),C.teal,2,'stroke-dasharray="5 4"')+circle(X(x),Y(y),7,C.blue)+circle(X(a),Y(b),5,C.teal);return [svg(s,'Original blue point and green reflected point'),`Original (${x}, ${y}) → image (${a}, ${b}) across the ${axis?'x':'y'}-axis. A point on the mirror line does not move.`]}},
  28:{task:'Keep the hypotenuse fixed. Change the angle and predict whether the opposite side becomes longer or shorter.',controls:[['h','Hypotenuse (cm)',2,15,10],['theta','Angle (degrees)',10,80,30]],run:({h,theta})=>{const ang=theta*Math.PI/180,a=h*Math.cos(ang),o=h*Math.sin(ang),scale=220/Math.max(a,o),X=150+a*scale,Y=272-o*scale;let s=`<polygon points="150,272 ${X},272 ${X},${Y}" fill="#dcebf9" stroke="${C.blue}" stroke-width="3"/>`+line(X-12,272,X-12,260)+line(X-12,260,X,260)+txt(150+(X-150)/2,294,a.toFixed(2)+' cm')+txt(X+68,(272+Y)/2,o.toFixed(2)+' cm')+txt(95,260,theta+'°');return [svg(s,'Right triangle with adjacent and opposite side lengths'),`Opposite = ${h} × sin(${theta}°) ≈ ${o.toFixed(2)} cm. Adjacent = ${h} × cos(${theta}°) ≈ ${a.toFixed(2)} cm.`]}},
  34:{task:'Choose counts of red and blue counters. Compare two red draws with and without replacement. Predict which is larger.',controls:[['r','Red counters',1,8,3],['b','Blue counters',1,8,2],['replace','Replacement (0 = no, 1 = yes)',0,1,0]],run:({r,b,replace})=>{const n=r+b,second=replace?r:r-1,d=replace?n:n-1;let s='';for(let i=0;i<n;i++)s+=circle(105+(i%8)*60,65+Math.floor(i/8)*45,17,i<r?'#bb4148':C.blue,i<r?'#bb4148':C.blue);s+=txt(320,185,`${r}/${n} × ${second}/${d}`,C.ink,28)+txt(320,235,`P(two red) ≈ ${(r/n*second/d*100).toFixed(1)}%`,C.teal,23);return [svg(s,'Red and blue counters with combined probability'),`First draw ${r}/${n}. Second draw ${second}/${d}. ${replace?'The counter was returned, so counts stay the same.':'One red counter was removed, so both counts change.'}`]}}
};

const draftsByContext = new WeakMap();
function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
export function mountLab(host, spec, context) {
  const id = Number(spec.id.slice(-2));
  const lab = cfg[id];
  if (!lab) { host.textContent = 'Experiment unavailable.'; return; }
  host.className = 'week-assessment math9-lab';
  host.replaceChildren(element('h3', spec.title), element('p', lab.task));
  const controls = element('div'), picture = element('div'), output = element('p');
  output.setAttribute('role', 'status');
  const fields = new Map();
  const initial = context.saved?.math9LabState || {};
  for (const [key, label, min, max, fallback] of lab.controls) {
    const row = element('label', label + ' '), value = element('strong');
    row.style.display = 'block';
    const input = element('input');
    const saved = Number(initial[key]);
    Object.assign(input, {type:'range', min:String(min), max:String(max), step:'1', value:String(Number.isInteger(saved) && saved >= min && saved <= max ? saved : fallback)});
    input.style.width = '100%';
    value.textContent = input.value;
    row.append(value, input);
    controls.append(row);
    fields.set(key, {input, value, fallback});
    input.addEventListener('input', () => { value.textContent = input.value; render(true); });
  }
  const reset = element('button', 'Reset experiment');
  reset.type = 'button';
  reset.addEventListener('click', () => {
    for (const {input,value,fallback} of fields.values()) { input.value = String(fallback); value.textContent = input.value; }
    render(true);
  });
  host.append(controls,picture,output,reset);
  function render(save) {
    const state = Object.fromEntries([...fields].map(([key,{input}]) => [key, Number(input.value)]));
    const [diagram, explanation] = lab.run(state);
    // The markup is assembled exclusively from the authored SVG models and bounded numeric sliders.
    picture.innerHTML = diagram;
    const svg = picture.querySelector('svg');
    if (svg) { svg.style.width = '100%'; svg.style.height = 'auto'; svg.style.display = 'block'; }
    output.textContent = explanation;
    if (save) context.update({math9LabState:state});
  }
  render(false);
}
export function mountPractice(marker, records, context) {
  const record = records.find(item => item.id === marker.dataset.assessment);
  if (!record) { marker.textContent = 'Practice question unavailable.'; return; }
  let drafts = draftsByContext.get(context);
  if (!drafts) { drafts = {...(context.saved?.math9Drafts || {})}; draftsByContext.set(context,drafts); }
  const id = record.id;
  const account = globalThis.AccountPages;
  const token = account?.token?.();
  let disposed = false;
  context.onDispose(() => { disposed = true; });
  const section = element('section'); section.className = 'week-assessment';
  const question = element('p', record.question);
  const label = element('label','Your answer and working');
  const input = element('textarea');
  input.rows=4; input.maxLength=2000; input.style.width='100%';
  input.value = typeof drafts[id] === 'string' ? drafts[id] : '';
  label.append(input);
  const button = element('button','Check your method'); button.type='button';
  const status = element('p'); status.setAttribute('role','status');
  const feedback = element('div'); feedback.hidden=true;
  const model = element('p'), explanation = element('p');
  feedback.append(element('strong','Model answer · Self-review, not an automatic grade'),model,explanation);
  input.addEventListener('input',() => {
    drafts[id]=input.value; context.update({math9Drafts:{...drafts}}); feedback.hidden=true;
  });
  button.addEventListener('click',async () => {
    feedback.hidden=true;
    if (!input.value.trim()) { status.textContent='Write your answer and show your working first.'; input.focus(); return; }
    if (!token || account.token() !== token) { status.textContent='Sign in, or reload if your account changed, to check your method.'; return; }
    const submitted=input.value;
    button.disabled=true; status.textContent='Checking for the model answer…';
    try {
      const result=await account.api('/api/course-assessments/math9/1.0/'+encodeURIComponent(id)+'/review','POST',{answer:submitted});
      if (disposed || account.token() !== token || input.value !== submitted) return;
      if (result?.mode !== 'self-review' || typeof result.modelAnswer !== 'string') throw Error('Feedback unavailable.');
      model.textContent=result.modelAnswer; explanation.textContent=result.feedback===result.modelAnswer?'Compare the steps with your own working. Correct any differences and try again.':result.feedback;
      feedback.hidden=false; status.textContent='Compare your method with the model answer.';
    } catch(error) {
      if (!disposed && account.token()===token) status.textContent=error.message || 'Feedback unavailable. Your answer is still here.';
    } finally { if (!disposed) { button.disabled=false; if(status.textContent==='Checking for the model answer…')status.textContent=''; } }
  });
  section.append(element('strong','Independent practice'),question,label,button,status,feedback);
  marker.replaceWith(section);
}
