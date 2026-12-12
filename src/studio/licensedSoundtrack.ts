// Explicit local soundtrack supplied by the user. No network media extraction.
export async function prepareLicensedSoundtrack(file:File,duration:number,signal:AbortSignal){
 if(file.size>150*1024*1024)throw Error('Soundtrack exceeds 150 MiB.');
 const bytes=await file.arrayBuffer();
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 const sha256=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 if(signal.aborted)throw new DOMException('Cancelled','AbortError');
 const sampleRate=48000;
 const ctx=new OfflineAudioContext(2,Math.max(1,Math.round(duration*sampleRate)),sampleRate);
 const decoded=await ctx.decodeAudioData(bytes);
 if(signal.aborted)throw new DOMException('Cancelled','AbortError');
 if(Math.abs(decoded.duration-duration)>.15)throw Error('Soundtrack must match the film timeline within 0.15 seconds ('+decoded.duration.toFixed(2)+' s versus '+duration.toFixed(2)+' s).');
 const source=ctx.createBufferSource();source.buffer=decoded;source.connect(ctx.destination);source.start(0);
 const audio=await ctx.startRendering();
 if(signal.aborted)throw new DOMException('Cancelled','AbortError');
 return {audio,provenance:{kind:'user-supplied-licensed' as const,name:file.name,sha256,sourceDuration:decoded.duration}};
}
