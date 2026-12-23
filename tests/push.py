from playwright.sync_api import sync_playwright
import subprocess,time
with sync_playwright() as p:
 proc=subprocess.Popen(['python3','-m','http.server','4064','--bind','127.0.0.1','-d','public'],stderr=subprocess.DEVNULL)
 try:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  c=b.new_context(permissions=['notifications'])
  origin='http://127.0.0.1:4064'
  page=c.new_page()
  page.goto(origin+'/catalog.json')
  session=c.new_cdp_session(page)
  regs=[]
  session.on('ServiceWorker.workerRegistrationUpdated',lambda x:regs.extend(x['registrations']))
  session.send('ServiceWorker.enable')
  t=c.new_page()
  t.goto(origin+'/commandes/')
  t.evaluate('async()=>{await navigator.serviceWorker.ready}')
  t.close()
  page.wait_for_timeout(300)
  rid=regs[-1]['registrationId']
  session.send('ServiceWorker.stopAllWorkers')
  session.send('ServiceWorker.deliverPushMessage',dict(origin=origin,registrationId=rid,data='{"number":"V-TEST"}'))
  for _ in range(60):
   page.wait_for_timeout(200)
   result=page.evaluate('''async()=>{
    const receipt=await caches.match('/last-background-alert')
    if(!receipt)return null
    const registration=await navigator.serviceWorker.getRegistration('/commandes/')
    return [await receipt.json(),(await registration.getNotifications()).map(n=>n.body)]
   }''')
   if result and result[1]:break
  assert result
  assert result[0]["background"] and result[1]==["V-TEST"]
  print("Web Push local OK")
  b.close()
 finally:proc.terminate()
