const helmet=require('helmet');const cors=require('cors');const env=require('../config/env');
module.exports=function security(app){
 app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'},contentSecurityPolicy:{directives:{defaultSrc:["'self'"],scriptSrc:["'self'","'unsafe-inline'","https://cdn.jsdelivr.net","https://connect.facebook.net"],scriptSrcAttr:["'unsafe-inline'"],styleSrc:["'self'","'unsafe-inline'","https://fonts.googleapis.com"],fontSrc:["'self'","data:","https://fonts.gstatic.com"],imgSrc:["'self'","data:","https:","https://www.facebook.com"],mediaSrc:["'self'","https:"],frameSrc:["'self'","https://www.youtube-nocookie.com","https://player.vimeo.com"],connectSrc:["'self'","https://*.supabase.co"],objectSrc:["'none'"],frameAncestors:["'none'"]}}}));
 app.use(cors({origin:env.CORS_ORIGIN==='*'?true:env.CORS_ORIGIN.split(',').map(s=>s.trim()),credentials:false}));
};
