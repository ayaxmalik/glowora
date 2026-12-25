const asyncHandler=require('../utils/asyncHandler');
const {supabase,hasSupabase}=require('../config/supabase');
const store=require('../services/store');
const {logAdminAction}=require('../middleware/adminAuth');

function normalizeUrls(value){
  if(!Array.isArray(value)) return [];
  return [...new Set(value.map(v=>String(v||'').trim()).filter(v=>{
    try { const u=new URL(v); return u.protocol==='https:'||u.protocol==='http:'; } catch { return false; }
  }))];
}
function orderedMedia(rows=[]){
  return rows.slice().sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));
}
function shapeProduct(p){
  const media=orderedMedia(p.product_images||[]);
  const images=media.filter(x=>(x.media_type||'image')==='image').map(x=>x.image_url).filter(Boolean);
  const videos=media.filter(x=>x.media_type==='video').map(x=>x.image_url).filter(Boolean);
  if(!videos.length&&p.video_url) videos.push(p.video_url);
  return {...p,active:p.is_published,featured:p.is_featured,images,videos,video_url:videos[0]||p.video_url||null};
}
async function replaceMedia(productId, images, videos){
  if(Array.isArray(images)){
    const d=await supabase.from('product_images').delete().eq('product_id',productId).eq('media_type','image');
    if(d.error) throw d.error;
    const urls=normalizeUrls(images);
    if(urls.length){const i=await supabase.from('product_images').insert(urls.map((url,n)=>({product_id:productId,image_url:url,sort_order:n,media_type:'image'})));if(i.error)throw i.error;}
  }
  if(Array.isArray(videos)){
    const d=await supabase.from('product_images').delete().eq('product_id',productId).eq('media_type','video');
    if(d.error) throw d.error;
    const urls=normalizeUrls(videos);
    if(urls.length){const i=await supabase.from('product_images').insert(urls.map((url,n)=>({product_id:productId,image_url:url,sort_order:n,media_type:'video'})));if(i.error)throw i.error;}
  }
}
exports.list=asyncHandler(async(_req,res)=>{
  if(!hasSupabase)return res.json({success:true,data:store.PRODUCTS});
  const {data,error}=await supabase.from('products').select('*,categories(slug,name),product_images(image_url,sort_order,media_type)').order('created_at',{ascending:false});
  if(error)throw error;
  res.json({success:true,data:(data||[]).map(shapeProduct)});
});
exports.create=asyncHandler(async(req,res)=>{
  if(!hasSupabase)return res.status(503).json({success:false,error:'Database unavailable'});
  const b=req.body||{}, images=normalizeUrls(b.images), videos=normalizeUrls(b.videos);
  const {data,error}=await supabase.from('products').insert({
    name:b.name,sku:b.sku||null,slug:b.slug||String(b.name||'product').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-'),
    short_description:b.short_description||'',description:b.description||b.short_description||'',
    price:Number(b.price||0),currency:['PKR','SAR','USD'].includes(b.currency)?b.currency:'PKR',
    stock:Number(b.stock||0),discount_percent:Number(b.discount_percent||0),is_new:!!b.is_new,best_seller:!!b.best_seller,
    category_id:b.category_id||null,is_published:b.active!==false,is_featured:!!b.featured,
    video_url:videos[0]||b.video_url||null
  }).select().single();
  if(error)throw error;
  await replaceMedia(data.id,images,videos);
  await logAdminAction(req.admin.id,'create_product','products',data.id,{});
  res.status(201).json({success:true,data});
});
exports.update=asyncHandler(async(req,res)=>{
  if(!hasSupabase)return res.status(503).json({success:false,error:'Database unavailable'});
  const b=req.body||{},patch={};
  for(const k of ['name','sku','slug','short_description','description','stock','category_id','is_new','best_seller'])if(b[k]!==undefined)patch[k]=b[k];
  if(b.price!==undefined)patch.price=Number(b.price);
  if(b.currency!==undefined&&['PKR','SAR','USD'].includes(b.currency))patch.currency=b.currency;
  if(b.discount_percent!==undefined)patch.discount_percent=Number(b.discount_percent);
  if(b.active!==undefined)patch.is_published=!!b.active;
  if(b.featured!==undefined)patch.is_featured=!!b.featured;
  if(Array.isArray(b.videos))patch.video_url=normalizeUrls(b.videos)[0]||null;
  else if(b.video_url!==undefined)patch.video_url=b.video_url||null;
  patch.updated_at=new Date().toISOString();
  const {data,error}=await supabase.from('products').update(patch).eq('id',req.params.id).select().single();
  if(error)throw error;
  await replaceMedia(req.params.id,b.images,b.videos);
  await logAdminAction(req.admin.id,'update_product','products',req.params.id,{});
  res.json({success:true,data});
});
async function removeOwnedMedia(urls){
  const groups=new Map();
  let complete=true;
  const buckets=[process.env.SUPABASE_PRODUCT_BUCKET||'product-images','product-videos'];
  for(const raw of urls){
    try{
      const u=new URL(raw), base=new URL(process.env.SUPABASE_URL);
      if(u.hostname!==base.hostname)continue;
      for(const bucket of buckets){
        const marker='/storage/v1/object/public/'+bucket+'/';
        const at=u.pathname.indexOf(marker);
        if(at<0)continue;
        const key=decodeURIComponent(u.pathname.slice(at+marker.length));
        if(key){if(!groups.has(bucket))groups.set(bucket,[]);groups.get(bucket).push(key);}
        break;
      }
    }catch(_){}
  }
  for(const [bucket,keys] of groups){
    const unique=[...new Set(keys)];
    if(unique.length){const result=await supabase.storage.from(bucket).remove(unique);if(result.error){complete=false;console.warn('[admin] product media cleanup failed',bucket,result.error.message);}}
  }
  return complete;
}
exports.remove=asyncHandler(async(req,res)=>{
  if(!hasSupabase)return res.status(503).json({success:false,error:'Database unavailable'});
  const {data:product,error:findError}=await supabase.from('products').select('id,video_url').eq('id',req.params.id).maybeSingle();
  if(findError)throw findError;
  if(!product)return res.status(404).json({success:false,error:'Product not found'});
  const {data:media,error:mediaError}=await supabase.from('product_images').select('image_url').eq('product_id',product.id);
  if(mediaError)throw mediaError;
  const urls=[...(media||[]).map(x=>x.image_url),product.video_url].filter(Boolean);
  // DB foreign keys keep historical order item names/prices while setting product_id to NULL.
  const {error}=await supabase.from('products').delete().eq('id',product.id);
  if(error)throw error;
  const uploadedMediaRemoved=await removeOwnedMedia(urls);
  await logAdminAction(req.admin.id,'delete_product_permanently','products',product.id,{media_count:urls.length,uploaded_media_removed:uploadedMediaRemoved});
  res.json({success:true,data:{deleted:true,uploadedMediaRemoved}});
});
exports.uploadImages=asyncHandler(async(req,res)=>{
  if(!hasSupabase)return res.status(503).json({success:false,error:'Image storage unavailable'});
  if(!req.files?.length)return res.status(400).json({success:false,error:'Image files select karein.'});
  const bucket=process.env.SUPABASE_PRODUCT_BUCKET||'product-images',urls=[];
  for(const file of req.files){
    const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif'}[file.mimetype];
    if(!ext)return res.status(400).json({success:false,error:'Unsupported image type'});
    const path='products/'+require('crypto').randomUUID()+'.'+ext;
    const {error}=await supabase.storage.from(bucket).upload(path,file.buffer,{contentType:file.mimetype,cacheControl:'31536000',upsert:false});
    if(error)throw error;
    const {data}=supabase.storage.from(bucket).getPublicUrl(path);urls.push(data.publicUrl);
    await logAdminAction(req.admin.id,'upload_product_image','storage',path,{});
  }
  res.status(201).json({success:true,data:{urls}});
});
exports.uploadVideos=asyncHandler(async(req,res)=>{
  if(!hasSupabase)return res.status(503).json({success:false,error:'Video storage unavailable'});
  if(!req.files?.length)return res.status(400).json({success:false,error:'Video files select karein.'});
  const urls=[];
  for(const file of req.files){
    const ext={'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'}[file.mimetype];
    if(!ext)return res.status(400).json({success:false,error:'MP4, WEBM ya MOV video upload karein.'});
    const path='products/'+require('crypto').randomUUID()+'.'+ext;
    const {error}=await supabase.storage.from('product-videos').upload(path,file.buffer,{contentType:file.mimetype,cacheControl:'31536000',upsert:false});
    if(error)throw error;
    const {data}=supabase.storage.from('product-videos').getPublicUrl(path);urls.push(data.publicUrl);
    await logAdminAction(req.admin.id,'upload_product_video','storage',path,{});
  }
  res.status(201).json({success:true,data:{urls}});
});
// Backwards-compatible single-video endpoint.
exports.uploadVideo=asyncHandler(async(req,res)=>{
  req.files=req.file?[req.file]:[];
  if(!hasSupabase)return res.status(503).json({success:false,error:'Video storage unavailable'});
  if(!req.file)return res.status(400).json({success:false,error:'Video file select karein.'});
  const ext={'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'}[req.file.mimetype];
  if(!ext)return res.status(400).json({success:false,error:'MP4, WEBM ya MOV video upload karein.'});
  const path='products/'+require('crypto').randomUUID()+'.'+ext;
  const {error}=await supabase.storage.from('product-videos').upload(path,req.file.buffer,{contentType:req.file.mimetype,cacheControl:'31536000',upsert:false});
  if(error)throw error;
  const {data}=supabase.storage.from('product-videos').getPublicUrl(path);
  await logAdminAction(req.admin.id,'upload_product_video','storage',path,{});
  res.status(201).json({success:true,data:{url:data.publicUrl,path}});
});
