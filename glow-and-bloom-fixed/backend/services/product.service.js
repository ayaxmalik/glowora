const { supabase, hasSupabase } = require('../config/supabase');
const store = require('./store');

function mapRow(row) {
  const media=(row.product_images||[]).slice().sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));
  const images=media.filter(i=>(i.media_type||'image')==='image').map(i=>i.image_url||i.url).filter(Boolean);
  const videos=media.filter(i=>i.media_type==='video').map(i=>i.image_url||i.url).filter(Boolean);
  if(!videos.length&&row.video_url) videos.push(row.video_url);
  return {
    id:row.id, sku:row.sku||'', name:row.name, slug:row.slug,
    short_description:row.short_description||row.description||'',
    description:row.description||'', category_id:row.category_id,
    category_slug:row.categories?.slug||null, stock:Number(row.stock||0),
    discount:Number(row.discount_percent||0), featured:!!(row.featured??row.is_featured),
    is_new:!!row.is_new, best_seller:!!row.best_seller,
    video_url:videos[0]||row.video_url||null, videos,
    active:row.active??row.is_published??true,
    images:images.length?images:['https://via.placeholder.com/600x600?text=Glow+%26+Bloom'],
    price:Number(row.price||0), original_price:Number(row.price||0), currency:row.currency||'PKR',
    prices:{[row.currency==='SAR'?'SA':row.currency==='USD'?'AE':'PK']:Number(row.price||0)}
  };
}
async function list({market='PK',category,search,sort,featured,best,isNew,limit}={}) {
  if(!hasSupabase)return listFallback({market,category,search,sort,featured,best,isNew,limit});
  const currency=market==='SA'?'SAR':market==='AE'?'USD':'PKR';
  let q=supabase.from('products').select('*, categories(slug,name), product_images(image_url,sort_order,media_type)').eq('is_published',true);\n  if(market!=='ALL')q=q.eq('currency',currency);
  if(category){
    const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(category);
    if(uuid)q=q.eq('category_id',category);
    else {const {data:cat,error:ce}=await supabase.from('categories').select('id').eq('slug',category).maybeSingle();if(ce)throw ce;if(!cat)return [];q=q.eq('category_id',cat.id);}
  }
  if(featured)q=q.eq('is_featured',true);
  if(best)q=q.eq('best_seller',true);
  if(isNew)q=q.eq('is_new',true);
  if(search)q=q.ilike('name',`%${String(search).replace(/[%_]/g,'')}%`);
  const {data,error}=await q.order('created_at',{ascending:false});if(error)throw error;
  let rows=(data||[]).map(mapRow);
  if(sort==='low')rows.sort((a,b)=>a.price-b.price);if(sort==='high')rows.sort((a,b)=>b.price-a.price);
  if(limit)rows=rows.slice(0,Math.max(1,Math.min(100,Number(limit)||20)));
  return rows;
}
async function getById(id,market='PK'){
  if(!hasSupabase)return getByIdFallback(id,market);
  const currency=market==='SA'?'SAR':market==='AE'?'USD':'PKR';
  let q=supabase.from('products').select('*, categories(slug,name), product_images(image_url,sort_order,media_type)').eq('id',id);\n  if(market!=='ALL')q=q.eq('currency',currency);\n  const {data,error}=await q.maybeSingle();
  if(error)throw error;return data?mapRow(data):null;
}
function listFallback({market='PK',category,search,sort,featured,best,isNew,limit}={}){
  let rows=store.PRODUCTS.slice();if(category)rows=rows.filter(p=>p.category_id===category||p.category===category);
  if(featured)rows=rows.filter(p=>p.featured);if(best)rows=rows.filter(p=>p.best_seller);if(isNew)rows=rows.filter(p=>p.is_new);
  if(search){const s=search.toLowerCase();rows=rows.filter(p=>p.name.toLowerCase().includes(s)||String(p.sku||'').toLowerCase().includes(s));}
  rows=rows.map(p=>({...p,price:market==='ALL'?(p.price??p.prices?.PK??0):(p.prices?.[market]??p.price??0),images:p.images||[],videos:p.videos|| (p.video_url?[p.video_url]:[])}));
  if(sort==='low')rows.sort((a,b)=>a.price-b.price);if(sort==='high')rows.sort((a,b)=>b.price-a.price);if(limit)rows=rows.slice(0,limit);return rows;
}
function getByIdFallback(id,market='PK'){const p=store.PRODUCTS.find(x=>x.id===id);return p?{...p,price:p.prices?.[market]??p.price??0}:null;}
module.exports={list,getById,mapRow};
