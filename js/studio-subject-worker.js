/* Same-origin CPU/WASM inference. Photos and tensors never leave this worker. */
'use strict';
let session, busy = false;
self.onmessage = /** Compute self.onmessage. */ async event => {
  const { id, pixels } = event.data;
  if (busy) { self.postMessage({id,error:'Subject selection is already running.'}); return; }
  busy = true;
  try {
    if (!session) {
      self.postMessage({id,progress:'Loading subject selection…'});
      importScripts('/vendor/studio-onnx/1.22.0/ort.wasm.min.js');
      ort.env.wasm.wasmPaths = '/vendor/studio-onnx/1.22.0/';
      ort.env.wasm.numThreads = 1;
      session = await ort.InferenceSession.create('/models/studio/u2netp.onnx', { executionProviders:['wasm'], graphOptimizationLevel:'all' });
    }
    self.postMessage({id,progress:'Selecting the subject…'});
    const rgba = new Uint8ClampedArray(pixels), n = 320 * 320, data = new Float32Array(n * 3);
    let max = 1; for(let i=0;i<rgba.length;i+=4)max=Math.max(max,rgba[i],rgba[i+1],rgba[i+2]);
    const means=[.485,.456,.406], std=[.229,.224,.225];
    for(let c=0;c<3;c++)for(let p=0;p<n;p++)data[c*n+p]=(rgba[p*4+c]/max-means[c])/std[c];
    const tensor = new ort.Tensor('float32',data,[1,3,320,320]);
    const output = await session.run({[session.inputNames[0]]:tensor});
    const values = output[session.outputNames[0]].data;
    let lo=Infinity,hi=-Infinity;for(let i=0;i<n;i++){lo=Math.min(lo,values[i]);hi=Math.max(hi,values[i]);}
    if(!Number.isFinite(lo)||hi-lo<.001)throw new Error('No clear subject was found. Try a photo with a more distinct subject.');
    const alpha = new Uint8ClampedArray(n);let foreground=0;
    for(let i=0;i<n;i++){alpha[i]=Math.round(255*(values[i]-lo)/(hi-lo));if(alpha[i]>160)foreground++;}
    tensor.dispose();Object.values(output).forEach(/** Apply value.dispose to this entry. */ value=>value.dispose());
    if(foreground<n*.005)throw new Error('No clear subject was found. Use a manual mask for this photo.');
    self.postMessage({id,alpha:alpha.buffer},[alpha.buffer]);
  }catch(error){session=null;self.postMessage({id,error:error.message||'Could not load subject selection. Try again or use a brush mask.'});}
  finally{busy=false;}
};
