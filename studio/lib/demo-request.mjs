const attempts = new Map();
const WINDOW = 10 * 60_000;

export function validateDemo(input) {
  const email = typeof input?.email === 'string' ? input.email.trim() : '';
  const phone = typeof input?.phone === 'string' ? input.phone.trim() : '';
  const details = typeof input?.details === 'string' ? input.details.trim() : '';
  const errors = {};
  if(!email || email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || /[\r\n]/.test(email)) errors.email = 'Enter a valid email address.';
  const digits = phone.replace(/\D/g,'');
  if(phone.length > 40 || !/^[+()\d .-]+$/.test(phone) || digits.length < 7 || digits.length > 15) errors.phone = 'Enter a phone number with 7–15 digits.';
  if(details.length < 10 || details.length > 3000) errors.details = 'Tell us about your request in 10–3,000 characters.';
  if(input?.website) errors.form = 'Please reload the page and try again.';
  return {value:{email,phone,details},errors};
}

function json(body,status=200,extra={}) {
  return Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
}

async function readBody(request) {
  if(Number(request.headers.get('content-length')) > 16_384) throw new Error('too_large');
  if(!request.body) return {};
  const reader=request.body.getReader(),chunks=[];
  let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16_384){await reader.cancel();throw new Error('too_large');}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;
  for(const part of chunks){bytes.set(part,offset);offset+=part.byteLength;}
  const text=new TextDecoder().decode(bytes);
  return request.headers.get('content-type')?.includes('application/json') ? JSON.parse(text) : Object.fromEntries(new URLSearchParams(text));
}

export async function submitDemo(request,fetcher=fetch,delivery={}) {
  const origin=request.headers.get('origin');
  if(!origin || origin !== new URL(request.url).origin) return json({ok:false,message:'Please submit your request from this website.'},403);
  const contentType=request.headers.get('content-type')||'';
  if(!contentType.includes('application/json') && !contentType.includes('application/x-www-form-urlencoded'))return json({ok:false,message:'Unsupported request format.'},415);
  let input;
  try{input=await readBody(request);}catch(error){return json({ok:false,message:error.message==='too_large'?'Your request is too long.':'Please check your request and try again.'},error.message==='too_large'?413:400);}
  const {value,errors}=validateDemo(input);
  if(Object.keys(errors).length)return json({ok:false,errors,message:'Please check the highlighted fields.'},422);
  const now=Date.now(),ip=request.headers.get('cf-connecting-ip')||'local';
  // Short-lived abuse protection. Store no submitted contact details.
  for(const [key,entry] of attempts)if(now-entry.since>WINDOW)attempts.delete(key);
  const entry=attempts.get(ip)||{since:now,count:0};
  if(entry.count>=4)return json({ok:false,message:'Please wait a few minutes before sending another request.'},429,{'Retry-After':'600'});
  if(attempts.size>=2000&&!attempts.has(ip))attempts.delete(attempts.keys().next().value);
  entry.count++;attempts.set(ip,entry);
  const endpoint = delivery.url;
  const token = delivery.token;
  let target;
  try { target = new URL(endpoint); } catch {}
  if (!token || !target || target.origin !== 'https://script.google.com' || !/^\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(target.pathname) || target.search || target.hash || target.username || target.password) return json({ok:false,code:'delivery_not_configured',message:'Online sending is temporarily unavailable. Please use the email option below.'},503);
  const requestId = typeof input.requestId === 'string' && /^[a-f0-9-]{36}$/i.test(input.requestId) ? input.requestId : crypto.randomUUID();
  try {
    const response = await fetcher(target.href, {
      method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:JSON.stringify({...value,requestId,token}), signal:AbortSignal.timeout(25_000),
    });
    let result;
    try { result = await response.json(); } catch { return json({ok:false,code:'delivery_invalid_response',message:'Delivery could not be confirmed. Your request has been kept; please use the email option below.'},502); }
    if (!response.ok || result?.ok !== true) return json({ok:false,code:result?.code==='daily_limit'?'delivery_daily_limit':'delivery_unavailable',message:'Your request could not be sent right now. Please use the email option below.'},503);
    return json({ok:true,message:'Request sent. We’ll get in touch to arrange your demo.'});
  } catch(error) {
    return json({ok:false,code:error.name==='TimeoutError'?'delivery_timeout':'delivery_connection_failed',message:'Delivery could not be confirmed. Your request has been kept; please use the email option below.'},502);
  }
}
