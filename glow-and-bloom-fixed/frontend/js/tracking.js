// Load Meta Pixel ID from the admin-controlled store settings.
(async function(){
  try{
    const response=await fetch('/api/settings/tracking',{cache:'no-store'});
    if(!response.ok)return;
    const result=await response.json();
    const settings=result&&result.data||{};
    const pixelId=String(settings.meta_pixel_id||'').trim();
    if(!settings.meta_pixel_enabled||!/^\\d{5,24}$/.test(pixelId)||window.fbq)return;
    !function(f,b,e,v,n,t,s){
      if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];
      t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s);
    }(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init',pixelId);
    window.fbq('track','PageView');
  }catch(error){console.warn('Meta Pixel settings unavailable.');}
})();
