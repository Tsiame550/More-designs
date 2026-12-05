import {mount} from './mount';
const handles=['I01','I02','I03','I04'].map(id=>{const host=document.getElementById(id);if(!host)throw new Error(id);return mount(host,id)});window.addEventListener('pagehide',()=>handles.forEach(h=>h.destroy()),{once:true});
