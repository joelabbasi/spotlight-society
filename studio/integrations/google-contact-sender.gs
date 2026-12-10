const CONTACT_RECIPIENT = 'joe@spotlightsociety.org';
function response_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return response_({service:'Spotlight Society contact sender',configured:!!PropertiesService.getScriptProperties().getProperty('FORM_TOKEN')}); }
function configureSender() {
  const remaining = MailApp.getRemainingDailyQuota();
  const properties = PropertiesService.getScriptProperties();
  if (!properties.getProperty('FORM_TOKEN')) properties.setProperty('FORM_TOKEN', Utilities.getUuid().replace(/-/g,'') + Utilities.getUuid().replace(/-/g,''));
  console.log('Sender configured. Remaining mail quota: ' + remaining);
}
function doPost(event) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return response_({ok:false,code:'busy'});
  try {
    const raw = event && event.postData && event.postData.contents || '';
    if (!raw || raw.length > 16384) return response_({ok:false,code:'invalid_request'});
    const input = JSON.parse(raw);
    const properties = PropertiesService.getScriptProperties();
    const token = properties.getProperty('FORM_TOKEN');
    if (!token || input.token !== token) return response_({ok:false,code:'unauthorized'});
    const email = String(input.email || '').trim();
    const phone = String(input.phone || '').trim();
    const details = String(input.details || '').trim();
    const requestId = String(input.requestId || '');
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || /[\r\n]/.test(email) || email.length > 254 || phone.length > 40 || !/^[+()\d .-]+$/.test(phone) || phone.replace(/\D/g,'').length < 7 || phone.replace(/\D/g,'').length > 15 || details.length < 10 || details.length > 3000 || !/^[a-f0-9-]{36}$/i.test(requestId)) return response_({ok:false,code:'invalid_request'});
    const day = Utilities.formatDate(new Date(),'America/Los_Angeles','yyyy-MM-dd');
    const sentKey = 'sent_' + requestId;
    if (properties.getProperty(sentKey)) return response_({ok:true,duplicate:true});
    const countKey = 'count_' + day;
    const count = Number(properties.getProperty(countKey) || 0);
    if (count >= 50 || MailApp.getRemainingDailyQuota() < 1) return response_({ok:false,code:'daily_limit'});
    MailApp.sendEmail({to:CONTACT_RECIPIENT,subject:'Website inquiry — Spotlight Society',body:'Email: ' + email + '\nPhone: ' + phone + '\n\n' + details,replyTo:email,name:'Spotlight Society website'});
    properties.setProperty(sentKey,String(Date.now()));
    properties.setProperty(countKey,String(count + 1));
    const entries = properties.getProperties();
    Object.keys(entries).forEach(function(key){
      if ((key.indexOf('sent_')===0 && Date.now()-Number(entries[key])>48*60*60*1000) || (key.indexOf('count_')===0 && key!==countKey)) properties.deleteProperty(key);
    });
    return response_({ok:true});
  } catch(error) { return response_({ok:false,code:'delivery_unavailable'}); }
  finally { lock.releaseLock(); }
}
