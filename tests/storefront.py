import os, tempfile, subprocess, json, uuid, time, pathlib
from playwright.sync_api import sync_playwright
with tempfile.TemporaryDirectory() as d, sync_playwright() as p:
 os.symlink(os.path.abspath('public'),d+'/public')
 import shutil,sys
 source=pathlib.Path(sys.argv[1])
 data=json.loads(source.read_text())
 pathlib.Path(d+'/.media').mkdir()
 for f in source.parent.glob('img-????????-????-????-????-????????????'):
  shutil.copy(f,d+'/.media')
 data['settings'].update(deliveryCost=8,packingCost=1,confirmationCost=1,returnCost=4)
 for item in data['products']:item['cost']=10
 data["products"][-1]["gallery"]=[data["design"]["slides"][0]["image"]]
 data.update(orders=[],visits=36)
 pathlib.Path(d+'/store.json').write_text(json.dumps(data))

 proc=subprocess.Popen(['node',os.path.abspath('server.mjs')],cwd=d,env=dict(PATH=os.environ['PATH'],ADMIN_EMAIL='owner@example.com',PORT='4063',LIVE_CHECKOUT='true'))
 try:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  t=b.new_page(viewport={'width':360,'height':760})
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.route('https://**',lambda route:route.abort())
  t.set_default_timeout(6000)
  time.sleep(.6)
  origin='http://localhost:4063'
  t.goto(origin+'/?utm_source=TikTok')
  t.wait_for_selector('article')
  t.wait_for_timeout(600)
  if t.locator('[data-rotation]').count():t.click('[data-rotation]')
  for w in [320,360,390,1280]:
   t.set_viewport_size({'width':w,'height':800})
   assert t.evaluate('document.documentElement.scrollWidth')<=w
   for i in range(1,4):
    t.click('[aria-label="Bannière '+str(i)+'"]')
    t.wait_for_timeout(400)
    t.locator('#hero').screenshot(path='/tmp/banner'+str(w)+'-'+str(i)+'.png')
    if w<=390:
     assert t.evaluate('''()=>{
      const rect=s=>document.querySelector('#hero '+s)?.getBoundingClientRect()
      const img=rect('.visual')
      return ['h1','.copy p','.copy button','.tag'].every(s=>{
       const r=rect(s)
       return !r || r.bottom<=img.y+1 || r.right<=img.x+1
      })
     }'''),(w,i)
  t.set_viewport_size({'width':360,'height':760})
  assert t.request.get(origin+'/sitemap.xml').text().count('<loc>')==9
  assert t.request.get(origin+'/robots.txt').ok
  for endpoint in ['admin','products','status','restore','manual','push-key','reset-visits']:
   assert t.request.post(origin+'/api/'+endpoint,data={}).status==401
  assert t.locator('article').count()==8
  assert not t.locator('[data-action=Deals]').count()
  t.locator('.save').first.click()
  assert 'Retirer' in t.locator('.save').first.get_attribute('aria-label')
  t.click('[aria-label="Bannière 1"]')
  t.click('.visual')
  assert t.locator('[data-photo]').count()==4
  t.click('[data-photo="1"]')
  assert t.locator('.preview img').get_attribute('src')==data['design']['slides'][0]['image']
  t.click('[data-photo=zoom]')
  assert t.locator('.preview.zoomed').count()
  t.click('[data-photo=zoom]')
  t.reload()
  t.wait_for_selector('#share')
  assert t.locator('meta[property="og:url"]').get_attribute('content').endswith(t.url.replace(origin,''))
  t.click('[data-action=close]')
  for word in ['telescopique','ENP-UEHH1XZT','مساحة']:
   t.fill('[data-search]',word)
   assert t.locator('article').count()==1,word
  t.locator('.picture').first.click()
  t.click('#toCart')
  if t.locator('dialog[open]').count():t.click('[data-action=close]')
  saved=t.evaluate("localStorage.getItem('bag')")
  assert saved
  t.locator('.picture').first.click()
  t.fill('#units','2')
  t.click('#buyNow')
  assert t.input_value('[data-quantity]')=='2'
  for field,value in dict(customer='Test local',phone='20000000',address='Adresse fictive').items():t.fill('#checkout [name='+field+']',value)
  for field in ['region','city']:t.select_option('#checkout [name='+field+']','Tunis')
  t.click('#checkout button')
  t.wait_for_selector('dialog a[href*="suivi"]')
  assert saved==t.evaluate("localStorage.getItem('bag')")
  store=json.load(open(d+'/store.json'))
  assert len(store['orders'])==1 and store['orders'][0]['items'][0]['q']==2 and store['orders'][0]['fee']==0
  t.click('[data-action=close]')
  t.click('.bag')
  t.click('[data-action=checkout]')
  assert t.input_value('[data-quantity]')=='1'
  t.click('[data-action=close]')
  t.set_viewport_size({'width':1280,'height':900})
  t.goto(origin+'/#dashboard')
  t.wait_for_selector('#loginForm')
  def api(k,data):
   return t.evaluate("""async ([k,data])=>{const r=await fetch('/api/'+k,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});return await r.json()}""",[k,data])
  password=str(uuid.uuid4())
  assert api('login',dict(email='owner@example.com',password=pathlib.Path(d+'/Admin-password.txt').read_text().strip(),newPassword=password))['ok']
  t.reload()
  t.wait_for_selector('#resetVisits')
  assert t.inner_text('#visitCount')=='37'
  t.set_viewport_size({'width':360,'height':760})
  assert t.locator('#visitPanel').evaluate('el=>el.scrollWidth<=el.clientWidth')
  t.once('dialog',lambda popup:popup.dismiss())
  t.click('#resetVisits')
  assert t.inner_text('#visitCount')=='37'
  t.once('dialog',lambda popup:popup.accept())
  t.click('#resetVisits')
  t.wait_for_selector('#visitCount:text-is("0")')
  assert api('admin',{})['visits']==37
  assert 'Lieu inconnu' in t.inner_text('#insights')
  t.set_viewport_size({'width':1280,'height':900})
  t.click('.tabs [data-action="dashboard:Orders"]')
  t.click('#orderList [data-action^="manage:"]')
  t.select_option('#manage [name=status]','Confirmed')
  t.fill('#manage [name=notes]','Interne')
  t.check('#manage [name=test]')
  t.click('#manage button.primary')
  t.wait_for_selector('dialog',state='hidden')
  t.wait_for_selector('#orderList')
  assert not t.locator('#orderList .order').count()
  t.select_option('.filters [name=kind]','test')
  assert t.locator('#orderList .order').count()==1
  order=api('admin',{})['orders'][0]
  assert order['source']=='tiktok' and order['notes']=='Interne'
  assert 'Interne' not in json.dumps(api('track',dict(id=order['id'])))
  t.click('.tabs [data-action="dashboard:Products"]')
  t.click('.inventory summary')
  t.fill('[name=stock0]','10')
  t.fill('[name=cost0]','11.9')
  t.click('#inventory .primary')
  t.wait_for_selector('.inventory:not([open])')
  t.locator('[aria-label=Modifier]').first.click()
  assert t.input_value('[name=cost]')=='11.9'
  assert t.input_value('[name=sku]')=='ENP-R1FBEC6X'
  t.fill('[name=video]','https://example.org/demo.mp4')
  t.click('dialog .primary')
  t.wait_for_selector('dialog',state='hidden')
  t.click('.tabs [data-action="dashboard:Settings"]')
  t.fill('#backup input',password)
  with t.expect_download() as archive:t.click('#backup button')
  archive.value.save_as(d+'/a.enc')
  t.set_input_files('#restore input[type=file]',d+'/a.enc')
  t.fill('#restore input[name=password]',password)
  t.once('dialog',lambda popup:popup.accept('RESTAURER'))
  t.click('#restore button')
  t.wait_for_selector('text=Restauration terminée')
  assert not t.inner_text('#restore [role=status]'),t.inner_text('#restore [role=status]')
  t.fill('[name=deliveryTime]','Test délai')
  t.check('[name=deliveryTimeConfirmed]')
  t.fill('[name=tiktok]','https://www.tiktok.com/@test')
  t.click('#config .primary')
  t.wait_for_timeout(500)
  t.goto(origin)
  t.wait_for_selector('#links a[href*=tiktok]')
  t.locator('.picture').first.click()
  assert 'Test délai' in t.inner_text('dialog')
  assert t.locator('[data-photo=video]').count()==1
  t.click('[data-action=close]')
  t.click('#language')
  t.wait_for_selector('html[dir=rtl] article')
  t.locator('.picture').first.click()
  t.click('#buyNow')
  t.wait_for_selector('#checkout')
  assert not errors,errors
  print('OK')
  b.close()
 finally:proc.terminate()
