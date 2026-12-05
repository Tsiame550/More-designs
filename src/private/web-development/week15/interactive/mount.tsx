import {createRoot} from 'react-dom/client';
import {Lab} from './Labs';
import type {Snapshot} from './Labs';
import './style.css';
type Options={initialState?:Snapshot;onState?:(s:Snapshot)=>void};
export function mount(host:HTMLElement,activity:string,options:Options={}){
 if(!['I01','I02','I03','I04'].includes(activity))throw new Error('Unknown activity');
 const container=document.createElement('section');container.className='w15-lab';host.append(container);const root=createRoot(container);let state:Snapshot=options.initialState??{},generation=0,disposed=false;
 const onState=(next:Snapshot)=>{if(disposed)return;state=structuredClone(next);options.onState?.(structuredClone(state));};
 const render=(initial:Snapshot)=>root.render(<><Lab key={generation} activity={activity} initial={initial} onState={onState}/><button type="button" onClick={reset}>Reset experiment</button></>);
 function reset(){if(disposed)return;state={};generation++;render({});options.onState?.({});}
 render(state);return {getState:()=>structuredClone(state),reset,destroy(){if(disposed)return;disposed=true;root.unmount();container.remove();}};
}
