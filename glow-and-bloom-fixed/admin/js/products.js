let PRODUCTS_CACHE = [];
let PRODUCT_IMAGE_PREVIEW_URLS = [];
let PRODUCT_VIDEO_PREVIEW_URLS = [];

function revokePreviewUrls(list){list.forEach(url=>URL.revokeObjectURL(url));list.length=0;}
function setProductImagePreview(files=[]){
  const wrap=document.getElementById('prodImagePreviewWrap');if(!wrap)return;
  revokePreviewUrls(PRODUCT_IMAGE_PREVIEW_URLS);wrap.innerHTML='';
  Array.from(files).forEach(file=>{
    const url=URL.createObjectURL(file);PRODUCT_IMAGE_PREVIEW_URLS.push(url);
    const img=document.createElement('img');img.src=url;img.alt=file.name;
    img.style.cssText='width:64px;height:64px;object-fit:cover;border-radius:8px;margin:4px';
    wrap.appendChild(img);
  });
  wrap.hidden=!files.length;
}
function setProductVideoPreview(files=[]){
  const wrap=document.getElementById('prodVideoPreviewWrap');if(!wrap)return;
  revokePreviewUrls(PRODUCT_VIDEO_PREVIEW_URLS);wrap.innerHTML='';
  Array.from(files).forEach(file=>{
    const url=URL.createObjectURL(file);PRODUCT_VIDEO_PREVIEW_URLS.push(url);
    const video=document.createElement('video');video.src=url;video.muted=true;video.playsInline=true;
    video.controls=true;video.preload='metadata';video.style.cssText='width:120px;height:76px;object-fit:cover;border-radius:8px;margin:4px;background:#111';
    wrap.appendChild(video);
  });
  wrap.hidden=!files.length;
}
document.getElementById('prodImageFile')?.addEventListener('change',e=>setProductImagePreview(e.target.files||[]));
document.getElementById('prodVideoFiles')?.addEventListener('change',e=>setProductVideoPreview(e.target.files||[]));

function mediaLines(value,label){
  const urls=String(value||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  for(const url of urls){
    let parsed;try{parsed=new URL(url);}catch{throw new Error(label+' URL sahi nahi hai: '+url);}
    if(!['http:','https:'].includes(parsed.protocol))throw new Error(label+' sirf http/https links accept karta hai.');
  }
  return [...new Set(urls)];
}
async function loadProducts(){
  const {data=[]}=await API.get('/admin/products');PRODUCTS_CACHE=data;
  document.getElementById('productsBody').innerHTML=data.map(p=>'<tr><td><img src="'+UI.escape(p.images?.[0]||'')+'" style="width:44px;height:44px;object-fit:cover;border-radius:8px"/></td><td>'+UI.escape(p.name)+'<br><small class="muted">'+UI.escape(p.sku||'')+'</small></td><td>'+UI.escape(p.categories?.name||p.category_id||'—')+'</td><td>'+p.stock+'</td><td>'+UI.money(p.price,p.currency||'PKR')+'</td><td>'+(p.discount_percent||p.discount||0)+'%</td><td>'+(p.active!==false?'✅':'⛔')+'</td><td><button class="btn btn-ghost btn-sm" onclick="editProduct(\''+p.id+'\')">Edit</button> <button class="btn btn-danger btn-sm" onclick="deleteProduct(\''+p.id+'\')">Delete</button></td></tr>').join('')||'<tr><td colspan="8" class="muted">No products</td></tr>';
}
function openProductModal(existing=null){
  const p=existing||{};document.getElementById('productModalTitle').textContent=existing?'Edit Product':'Add Product';
  document.getElementById('prodId').value=p.id||'';document.getElementById('prodName').value=p.name||'';document.getElementById('prodSku').value=p.sku||'';
  document.getElementById('prodCategory').value=p.category_id||'';document.getElementById('prodStock').value=p.stock||0;document.getElementById('prodDiscount').value=p.discount_percent||p.discount||0;
  document.getElementById('prodDesc').value=p.description||'';document.getElementById('prodShort').value=p.short_description||'';
  const imgs=Array.isArray(p.images)?p.images:(p.product_images||[]).filter(x=>(x.media_type||'image')==='image').map(x=>x.image_url).filter(Boolean);
  const vids=Array.isArray(p.videos)?p.videos:(p.product_images||[]).filter(x=>x.media_type==='video').map(x=>x.image_url).filter(Boolean);
  if(!vids.length&&p.video_url)vids.push(p.video_url);
  document.getElementById('prodImage').value=imgs.join('\n');
  document.getElementById('prodVideos').value=vids.join('\n');
  document.getElementById('prodImageFile').value='';document.getElementById('prodVideoFiles').value='';
  setProductImagePreview([]);setProductVideoPreview([]);
  document.getElementById('prodPrice').value=p.price||'';document.getElementById('prodCurrency').value=p.currency||'PKR';
  document.getElementById('prodFeatured').checked=!!p.featured;document.getElementById('prodNew').checked=!!p.is_new;
  document.getElementById('prodBest').checked=!!p.best_seller;document.getElementById('prodActive').checked=p.active!==false;
  UI.openModal('productModal');
}
async function editProduct(id){const p=PRODUCTS_CACHE.find(x=>x.id===id);if(p)openProductModal(p);}
async function saveProduct(){
  const button=document.getElementById('saveProductBtn');if(button?.disabled)return;
  const originalLabel=button?.textContent||'Save Product';if(button){button.disabled=true;button.textContent='Saving...';}
  try{
    const id=document.getElementById('prodId').value;
    const payload={
      name:document.getElementById('prodName').value.trim(),sku:document.getElementById('prodSku').value.trim(),
      slug:document.getElementById('prodName').value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),
      category_id:document.getElementById('prodCategory').value||null,stock:Number(document.getElementById('prodStock').value),
      discount_percent:Number(document.getElementById('prodDiscount').value),description:document.getElementById('prodDesc').value,
      short_description:document.getElementById('prodShort').value,images:mediaLines(document.getElementById('prodImage').value,'Image'),
      videos:mediaLines(document.getElementById('prodVideos').value,'Video'),featured:document.getElementById('prodFeatured').checked,
      is_new:document.getElementById('prodNew').checked,best_seller:document.getElementById('prodBest').checked,
      active:document.getElementById('prodActive').checked,price:Number(document.getElementById('prodPrice').value),
      currency:document.getElementById('prodCurrency').value
    };
    payload.video_url=payload.videos[0]||null;
    if(!payload.name)throw new Error('Product name zaroor likhein.');
    if(!payload.sku)throw new Error('Product SKU zaroor likhein.');
    if(!Number.isFinite(payload.price)||payload.price<=0)throw new Error('Valid product price enter karein.');
    if(!Number.isFinite(payload.stock)||payload.stock<0)throw new Error('Valid stock quantity enter karein.');
    const imageFiles=Array.from(document.getElementById('prodImageFile').files||[]);
    if(imageFiles.length){
      const form=new FormData();imageFiles.forEach(file=>form.append('images',file));
      const result=await API.post('/admin/products/upload-images',form);
      payload.images=payload.images.concat(result.data.urls||[]);
    }
    const videoFiles=Array.from(document.getElementById('prodVideoFiles').files||[]);
    if(videoFiles.length){
      const form=new FormData();videoFiles.forEach(file=>form.append('videos',file));
      const result=await API.post('/admin/products/upload-videos',form);
      payload.videos=payload.videos.concat(result.data.urls||[]);
      payload.video_url=payload.videos[0]||null;
    }
    if(id)await API.put('/admin/products/'+id,payload);else await API.post('/admin/products',payload);
    await loadProducts();UI.closeModal('productModal');
    document.getElementById('prodImageFile').value='';document.getElementById('prodVideoFiles').value='';
    setProductImagePreview([]);setProductVideoPreview([]);UI.toast('Product saved ✓');
  }catch(e){UI.toast(e.message||'Product save nahi ho saka. Dobara try karein.','error');}
  finally{if(button){button.disabled=false;button.textContent=originalLabel;}}
}
window.saveProduct=saveProduct;
async function deleteProduct(id){const p=PRODUCTS_CACHE.find(x=>x.id===id);if(!confirm('Permanently delete '+(p?.name||'this product')+'? It will be removed from the database and its uploaded media will be cleaned up. Existing order history will keep its saved item details.'))return;try{const result=await API.del('/admin/products/'+id);UI.toast(result.data?.uploadedMediaRemoved===false?'Product deleted; some uploaded media files need storage cleanup.':'Product permanently deleted');await loadProducts();}catch(e){UI.toast(e.message,'error');}}
