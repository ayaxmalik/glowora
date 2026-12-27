const { supabase, hasSupabase } = require('../config/supabase');
const store = require('./store');

const MARKET_CURRENCIES = { PK:'PKR', SA:'SAR', AE:'AED', US:'USD' };
const CURRENCY_MARKETS = { PKR:'PK', SAR:'SA', AED:'AE', USD:'US' };
const PRODUCT_SELECT = '*, categories(slug,name), product_images(image_url,sort_order,media_type)';

function mapRow(row) {
  const media=(row.product_images||[]).slice().sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));
  const images=media.filter(i=>(i.media_type||'image')==='image').map(i=>i.image_url||i.url).filter(Boolean);
  const videos=media.filter(i=>i.media_type==='video').map(i=>i.image_url||i.url).filter(Boolean);
  if(!videos.length&&row.video_url) videos.push(row.video_url);
  const currency=row.currency||'PKR';
  const marketCode=CURRENCY_MARKETS[currency]||'PK';
  return {
    id:row.id, sku:row.sku||'', name:row.name, slug:row.slug, updated_at:row.updated_at||row.created_at||null,
    short_description:row.short_description||row.description||'',
    description:row.description||'', category_id:row.category_id,
    category_slug:row.categories?.slug||null, stock:Number(row.stock||0),
    discount:Number(row.discount_percent||0), featured:!!(row.featured??row.is_featured),
    is_new:!!row.is_new, best_seller:!!row.best_seller,
    video_url:videos[0]||row.video_url||null, videos,
    active:row.active??row.is_published??true,
    images:images.length?images:['https://via.placeholder.com/600x600?text=Glow+%26+Bloom'],
    price:Number(row.price||0), original_price:Number(row.price||0), currency,
    prices:{[marketCode]:Number(row.price||0)}
  };
}

function buildProductQuery({currency,category,search,featured,best,isNew}={}) {
  let q=supabase.from('products').select(PRODUCT_SELECT).eq('is_published',true);
  if(currency) q=q.eq('currency',currency);
  if(category) {
    const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(category);
    if(uuid) q=q.eq('category_id',category);
    else return supabase.from('categories').select('id').eq('slug',category).maybeSingle().then(({data,error})=>{
      if(error) throw error;
      if(!data) return {query:null};
      let filtered=supabase.from('products').select(PRODUCT_SELECT).eq('is_published',true);
      if(currency) filtered=filtered.eq('currency',currency);
      filtered=filtered.eq('category_id',data.id);
      if(featured) filtered=filtered.eq('is_featured',true);
      if(best) filtered=filtered.eq('best_seller',true);
      if(isNew) filtered=filtered.eq('is_new',true);
      if(search) filtered=filtered.ilike('name',`%${String(search).replace(/[%_]/g,'')}%`);
      return {query:filtered};
    });
  }
  if(featured) q=q.eq('is_featured',true);
  if(best) q=q.eq('best_seller',true);
  if(isNew) q=q.eq('is_new',true);
  if(search) q=q.ilike('name',`%${String(search).replace(/[%_]/g,'')}%`);
  return {query:q};
}

async function runProductQuery(filters) {
  const built=await buildProductQuery(filters);
  if(!built.query) return [];
  const {data,error}=await built.query.order('created_at',{ascending:false});
  if(error) throw error;
  return data||[];
}

async function list({market='PK',category,search,sort,featured,best,isNew,limit}={}) {
  if(!hasSupabase)return listFallback({market,category,search,sort,featured,best,isNew,limit});
  const currency=market==='ALL'?null:(MARKET_CURRENCIES[market]||'PKR');
  let rows=await runProductQuery({currency,category,search,featured,best,isNew});
  // If a market has no published products yet, keep the catalogue visible and
  // show each item's actual stored currency instead of an empty shop.
  if(!rows.length && market!=='ALL') rows=await runProductQuery({currency:null,category,search,featured,best,isNew});
  rows=rows.map(mapRow);
  if(sort==='low')rows.sort((a,b)=>a.price-b.price);
  if(sort==='high')rows.sort((a,b)=>b.price-a.price);
  if(limit)rows=rows.slice(0,Math.max(1,Math.min(100,Number(limit)||20)));
  return rows;
}

async function getById(id,market='PK') {
  if(!hasSupabase)return getByIdFallback(id,market);
  const currency=market==='ALL'?null:(MARKET_CURRENCIES[market]||'PKR');
  let q=supabase.from('products').select(PRODUCT_SELECT).eq('id',id);
  if(currency) q=q.eq('currency',currency);
  let {data,error}=await q.maybeSingle();
  if(error)throw error;
  // Product detail links remain usable when the selected market has no price yet.
  if(!data && currency) {
    const fallback=await supabase.from('products').select(PRODUCT_SELECT).eq('id',id).maybeSingle();
    if(fallback.error)throw fallback.error;
    data=fallback.data;
  }
  return data?mapRow(data):null;
}

function listFallback({market='PK',category,search,sort,featured,best,isNew,limit}={}) {
  let rows=store.PRODUCTS.slice();
  if(category)rows=rows.filter(p=>p.category_id===category||p.category===category);
  if(featured)rows=rows.filter(p=>p.featured);
  if(best)rows=rows.filter(p=>p.best_seller);
  if(isNew)rows=rows.filter(p=>p.is_new);
  if(search){const s=search.toLowerCase();rows=rows.filter(p=>p.name.toLowerCase().includes(s)||String(p.sku||'').toLowerCase().includes(s));}
  rows=rows.map(p=>({...p,price:market==='ALL'?(p.price??p.prices?.PK??0):(p.prices?.[market]??p.price??0),images:p.images||[],videos:p.videos|| (p.video_url?[p.video_url]:[])}));
  if(sort==='low')rows.sort((a,b)=>a.price-b.price);
  if(sort==='high')rows.sort((a,b)=>b.price-a.price);
  if(limit)rows=rows.slice(0,limit);
  return rows;
}
function getByIdFallback(id,market='PK'){const p=store.PRODUCTS.find(x=>x.id===id);return p?{...p,price:p.prices?.[market]??p.price??0}:null;}
module.exports={list,getById,mapRow};