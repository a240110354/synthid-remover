// Estimate a white four-point sparkle against the surrounding pixels. Keep
// ordinary corners intact unless a bright, isolated centre and arms agree.
export type Mark = {x:number,y:number,r:number,score:number}
export function corner(ctx:CanvasRenderingContext2D):Mark | undefined {
 const {width:w,height:h}=ctx.canvas, side=Math.min(w,h)
 if(side<40)return
 const n=Math.min(512,Math.ceil(side*.29)), a=ctx.getImageData(w-n,h-n,n,n).data
 const y=new Float32Array(n*n)
 for(let i=0;i<y.length;i++)y[i]=(a[i*4]+a[i*4+1]*2+a[i*4+2])/4
 let best:Mark|undefined
 for(let r=Math.max(4,Math.floor(side*.013));r<Math.min(n*.44,side*.09);r=Math.ceil(r*1.22)){
  const step=Math.max(1,r>>3), k=Math.round(r*.55), b=Math.round(r*.85)
  for(let j=n-r-1;j>=Math.max(r,n-4*r);j-=step)for(let i=n-r-1;i>=Math.max(r,n-4*r);i-=step){
   const p=j*n+i
   if(y[p]<119)continue
   const bg=[y[p-b*n-b],y[p-b*n+b],y[p+b*n-b],y[p+b*n+b],y[p-k*n-k],y[p-k*n+k],y[p+k*n-k],y[p+k*n+k]]
   const mean=bg.reduce((s,v)=>s+v)/bg.length
   const arms=Math.min(y[p-k],y[p+k],y[p-k*n],y[p+k*n])
   const score=Math.min(y[p],arms)-mean-.45*(Math.max(...bg)-Math.min(...bg))
   if(score>17 && score>(best?.score??0))best={x:w-n+i,y:h-n+j,r,score}
  }
 }
 if(best){
  // Find the actual tips rather than using the inner test radius.
  const x=best.x-w+n,z=best.y-h+n,p=z*n+x,r=best.r
  const tips=[-1,1,n,-n].map(d=>{let l=1;while(l<r*2.3&&y[p+d*l]>y[p]-best!.score*.65)l++;return l}).sort((a,b)=>a-b)
  best.r=Math.round(Math.max(r*.72,tips[2])+2)
 }
 return best
}
export function repair(c:CanvasRenderingContext2D,m:Mark,amount:number){
 const {x,y,r}=m, d=r+3,n=2*d+1,im=c.getImageData(x-d,y-d,n,n),a=im.data
 const ix=(i:number,j:number)=>4*((j+d)*n+i+d)
 for(let j=-r;j<=r;j++){
  const u=Math.abs(j)/r, span=Math.ceil(r*(1-Math.sqrt(Math.max(0,1-(1-u)**2))))+2
  for(let i=-span;i<=span;i++){
   const p=ix(i,j), q=ix(-span-1,j),t=ix(span+1,j), f=(i+span+1)/(2*span+2)
   for(let k=0;k<3;k++)a[p+k]+=amount/100*((1-f)*a[q+k]+f*a[t+k]-a[p+k])
  }
 }
 c.putImageData(im,x-d,y-d)
}
// Small deterministic luma perturbation; never infer detection from this.
export function texture(c:CanvasRenderingContext2D,amount:number){
 if(!amount)return
 const {width,height}=c.canvas,im=c.getImageData(0,0,width,height),a=im.data
 let seed=width+height*10007
 for(let i=0;i<a.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const delta=Math.round((seed/4294967296-.5)*amount*.14);a[i]+=delta;a[i+1]+=delta;a[i+2]+=delta}
 c.putImageData(im,0,0)
}
export function surface(width:number,height:number){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
 const c=canvas.getContext('2d',{willReadFrequently:true});if(!c)throw Error('canvas');return c
}
export function render(c:CanvasRenderingContext2D,mark:number,signal:number){
 const match=corner(c);if(match&&mark)repair(c,match,mark);texture(c,signal);return match
}
