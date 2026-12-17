// Sample the photo once, then map moving stars back into photo coordinates.
const cache=new WeakMap()
function sample(img){
 const scale=Math.min(1,480/Math.max(img.naturalWidth,img.naturalHeight))
 const c=document.createElement('canvas'),w=c.width=Math.max(1,Math.round(img.naturalWidth*scale)),h=c.height=Math.max(1,Math.round(img.naturalHeight*scale))
 const ctx=c.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(img,0,0,w,h)
 const data=ctx.getImageData(0,0,w,h).data
 const bright=new Uint8Array(w*h),mask=new Float32Array(w*h)
 for(let i=0;i<bright.length;i++)bright[i]=Math.max(data[i*4],data[i*4+1],data[i*4+2])
 // Expand bright edges slightly to protect planet rims and rings.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let peak=0
   for(let j=Math.max(0,y-2);j<=Math.min(h-1,y+2);j++)
    for(let k=Math.max(0,x-2);k<=Math.min(w-1,x+2);k++)peak=Math.max(peak,bright[j*w+k])
   mask[y*w+x]=Math.min(1,Math.max(0,(23-peak)/16))
 }
 // Exclude enclosed shadows inside planets. Only allow connected dark sky.
 const seen=new Uint8Array(w*h),queue=[]
 function push(i){if(!seen[i]&&mask[i]>.15){seen[i]=1;queue.push(i)}}
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}
 for(let n=0;n<queue.length;n++){const i=queue[n];if(i%w)push(i-1);if(i%w<w-1)push(i+1);if(i>=w)push(i-w);if(i+w<w*h)push(i+w)}
 for(let i=0;i<mask.length;i++)if(!seen[i])mask[i]=0
 return {mask,w,h}
}
export function sky(img,x,y,width,height){
 if(!img?.naturalWidth)return ()=>1
 let entry=cache.get(img)
 if(!entry||entry.src!==img.src){
  entry={src:img.src};cache.set(img,entry)
  try{entry.data=sample(img)}catch{
   // The original may have loaded without CORS. Hide overlay stars until readable.
   const copy=new Image();copy.crossOrigin='anonymous'
   copy.onload=()=>{try{entry.data=sample(copy)}catch{}}
   copy.src=img.src
  }
 }
 return (px,py)=>{
  const u=(px-x)/width,v=(py-y)/height
  if(u<0||u>=1||v<0||v>=1)return 1
  if(!entry.data)return 0
  const {mask,w,h}=entry.data
  // Interpolate the mask to prevent abrupt flicker at thin edges.
  const sx=u*(w-1),sy=v*(h-1),i=Math.floor(sx),j=Math.floor(sy)
  const a=sx-i,b=sy-j,k=j*w+i
  return (1-b)*((1-a)*mask[k]+a*mask[k+1])+b*((1-a)*mask[k+w]+a*mask[k+w+1])
 }
}
